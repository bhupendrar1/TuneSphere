# TuneSphere backend

Use Node.js 24. From the backend directory run npm ci. If .env is missing,
copy .env.example to .env and supply a MongoDB URI, a random JWT secret and
an ImageKit private key. Set NODE_ENV=production when serving over HTTPS.

Run npm start (port 3000 by default), npm run dev for watch mode or npm test
for local HTTP tests with mocked persistence and storage.

## API

Send JSON unless uploading. Keep the token cookie returned by registration
or login. Sessions expire after seven days.

- POST /api/auth/register accepts username, email, password (up to 72 bytes)
  and optional role (user or artist).
- POST /api/auth/login accepts password and username or email.
- POST /api/auth/logout clears the cookie.

Both roles can browse the catalog.

- GET /api/music?q=love&page=1&limit=20 searches titles ignoring case.
  Add artist=<artistId> to filter. All parameters are optional. Providing
  page or limit enables pagination with a maximum limit of 100.
- GET /api/music/:musicId returns a track.
- GET /api/music/albums lists albums.
- GET /api/music/albums/:albumId includes the album tracks.

Only artists can publish.

- POST /api/music/upload accepts multipart fields title and music (25 MiB
  maximum). The API checks the declared audio MIME type only.
- POST /api/music/album accepts a title and musics, an ordered array of
  unique track IDs belonging to the signed-in artist.

Titles are limited to 200 characters.
