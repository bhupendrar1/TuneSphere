const Music = require("../models/music.model");
const Album = require("../models/album.model");
const storage = require("../services/storage.service");

const validId = value => typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
const validTitle = value => typeof value === "string" && value.trim() && value.trim().length <= 200;

const formats = new Map([
  ["audio/mpeg", "mp3"], ["audio/mp3", "mp3"], ["audio/wav", "wav"],
  ["audio/x-wav", "wav"], ["audio/ogg", "ogg"], ["audio/flac", "flac"],
  ["audio/mp4", "m4a"], ["audio/x-m4a", "m4a"], ["audio/aac", "aac"],
  ["audio/webm", "webm"]
]);

async function createMusic(req, res) {
  const title = req.body?.title;
  if (!validTitle(title) || !req.file?.size) {
    return res.status(400).json({ message: "Provide a title and a nonempty music file" });
  }
  const extension = formats.get(req.file.mimetype);
  if (!extension) return res.status(415).json({ message: "Unsupported audio type" });

  let result;
  try {
    result = await storage.uploadFile(req.file, extension);
    if (!result?.url) throw new Error("Missing upload URL");
  } catch {
    return res.status(502).json({ message: "Audio storage failed" });
  }
  const { _id: id, uri, artist } = await Music.create({
    uri: result.url, title: title.trim(), artist: req.user.id
  });
  res.status(201).json({
    message: "Music created successfully", music: { id, uri, title: title.trim(), artist }
  });
}

async function createAlbum(req, res) {
  const { title, musics } = req.body || {};
  if (!validTitle(title) || !Array.isArray(musics) || !musics.length ||
      !musics.every(validId) || new Set(musics.map(id => id.toLowerCase())).size !== musics.length) {
    return res.status(400).json({ message: "Provide a title and a list of unique track IDs" });
  }
  const artist = req.user.id;
  const count = await Music.countDocuments({ _id: { $in: musics }, artist });
  if (count !== musics.length) {
    return res.status(400).json({ message: "All tracks must exist and belong to you" });
  }
  const album = await Album.create({ title: title.trim(), musics, artist });
  res.status(201).json({
    message: "Album created successfully", album: { id: album._id, title: album.title, musics, artist }
  });
}

async function getAllMusics(req, res) {
  const { q = "", artist, page = "1", limit = "20" } = req.query;
  const positive = value => typeof value === "string" && /^[1-9]\d{0,5}$/.test(value);
  if (typeof q !== "string" || q.length > 100 || (artist !== undefined && !validId(artist)) ||
      !positive(page) || !positive(limit) || Number(limit) > 100) {
    return res.status(400).json({ message: "Invalid search or pagination parameters" });
  }
  const filter = {};
  if (artist) filter.artist = artist;
  if (q.trim()) filter.title = new RegExp(q.trim().replace(/[.*+?^$()|[\]\\]/g, "\\$&"), "i");
  const query = Music.find(filter).populate("artist", "username").sort({ _id: -1 });
  // Preserve the original full catalog for clients that omit pagination.
  if (req.query.page !== undefined || req.query.limit !== undefined) {
    query.skip((Number(page) - 1) * Number(limit)).limit(Number(limit));
  }
  res.json({ message: "All musics retrieved successfully", musics: await query });
}

async function getAllAlbums(req, res) {
  const albums = await Album.find().select("title artist").populate("artist", "username");
  res.json({ message: "All albums retrieved successfully", albums });
}

async function getAlbumById(req, res) {
  const { albumId } = req.params;
  if (!validId(albumId)) return res.status(400).json({ message: "Invalid album ID" });
  const album = await Album.findById(albumId).populate("artist", "username").populate("musics");
  if (!album) return res.status(404).json({ message: "Album not found" });
  res.json({ message: "Album retrieved successfully", album });
}

async function getMusicById(req, res) {
  const { musicId } = req.params;
  if (!validId(musicId)) return res.status(400).json({ message: "Invalid track ID" });
  const music = await Music.findById(musicId).populate("artist", "username");
  if (!music) return res.status(404).json({ message: "Track not found" });
  res.json({ music });
}

module.exports = { createMusic, createAlbum, getAllMusics, getAllAlbums, getAlbumById, getMusicById };
