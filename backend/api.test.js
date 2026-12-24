const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
process.env.JWT_SECRET = "local-test-only";
process.env.IMAGEKIT_PRIVATE_KEY = "local-test-only";
const app = require("./src/app");
const Music = require("./src/models/music.model");
const Album = require("./src/models/album.model");
const User = require("./src/models/user.model");
const storage = require("./src/services/storage.service");
const id = "a".repeat(24);
let server, base;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port + "/api/";
});
after(() => server.close());

function request(path, role, data) {
  const headers = {};
  if (role) headers.cookie = "token=" + jwt.sign({ id, role }, process.env.JWT_SECRET);
  let body = data;
  if (data && !(data instanceof FormData)) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(data);
  }
  return fetch(base + path, { headers, method: body ? "POST" : "GET", body });
}

test("health reports database availability", async t => {
  const connection = require("mongoose").connection;
  const health = () => fetch(new URL("/health", base));
  assert.equal((await health()).status, 503);
  t.mock.getter(connection, "readyState", () => 1);
  assert.equal((await health()).status, 200);
});

test("authentication and publishing permissions", async () => {
  assert.equal((await request("music")).status, 401);
  assert.equal((await request("music/upload", "user", {})).status, 403);
  assert.equal((await request("auth/login", null, { email: {}, password: "x" })).status, 400);
});

test("registration hashes passwords and sets a protected session", async t => {
  let saved;
  t.mock.method(User, "create", data => saved = { ...data, _id: id });
  const data = { username: "test", email: "test@example.com", password: "example" };
  const result = await request("auth/register", null, data);
  assert.equal(result.status, 201);
  assert.match(result.headers.get("set-cookie"), /HttpOnly/);
  assert.equal((await result.json()).user.password, undefined);
  assert.notEqual(saved.password, data.password);
  t.mock.method(User, "findOne", () => saved);
  assert.equal((await request("auth/login", null, data)).status, 200);
});

test("upload validation and storage failure", async t => {
  assert.equal((await request("music/upload", "artist", {})).status, 400);
  function upload(type) {
    const form = new FormData();
    form.set("title", "Track");
    form.set("music", new Blob(["fixture"], { type }), "test");
    return request("music/upload", "artist", form);
  }
  const mock = t.mock.method(storage, "uploadFile", () => { throw Error(); });
  assert.equal((await upload("text/plain")).status, 415);
  assert.equal(mock.mock.callCount(), 0);
  assert.equal((await upload("audio/mpeg")).status, 502);
  mock.mock.mockImplementation(() => ({ url: "https://example.com/file" }));
  t.mock.method(Music, "create", data => ({ ...data, _id: id }));
  assert.equal((await upload("audio/mpeg")).status, 201);
});

test("albums require unique owned tracks", async t => {
  const create = musics => request("music/album", "artist", { title: "Album", musics });
  assert.equal((await create([id, id])).status, 400);
  const count = t.mock.method(Music, "countDocuments", () => 0);
  assert.equal((await create([id])).status, 400);
  assert.equal(count.mock.calls[0].arguments[0].artist, id);
  count.mock.mockImplementation(() => 1);
  t.mock.method(Album, "create", data => ({ ...data, _id: id }));
  assert.equal((await create([id])).status, 201);
});

test("invalid and missing IDs", async t => {
  assert.equal((await request("music/albums/bad", "user")).status, 400);
  t.mock.method(Album, "findById", () => ({ populate: () => ({ populate: () => null }) }));
  assert.equal((await request("music/albums/" + id, "user")).status, 404);
  t.mock.method(Music, "findById", () => ({ populate: () => ({ _id: id }) }));
  assert.equal((await request("music/" + id, "artist")).status, 200);
});

test("literal title search and pagination", async t => {
  assert.equal((await request("music?limit=101", "user")).status, 400);
  const query = new Music.Query();
  t.mock.method(query, "exec", async () => []);
  t.mock.method(Music, "find", filter => query.find(filter));
  const response = await request("music?q=a.b&page=3&limit=5&artist=" + id, "user");
  assert.equal(response.status, 200);
  assert.equal(query.getFilter().title.test("axb"), false);
  assert.equal(query.getFilter().title.test("A.B"), true);
  assert.equal(query.getFilter().artist, id);
  assert.equal(query.getOptions().skip, 10);
  assert.equal(query.getOptions().limit, 5);
});
