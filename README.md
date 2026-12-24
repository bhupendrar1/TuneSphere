# 🎵 TuneSphere — Music Publishing & Catalog REST API

A **backend-focused music application** built with **Node.js, Express.js, MongoDB, Mongoose, and ImageKit**. TuneSphere supports user and artist accounts, secure cookie-based authentication, cloud audio uploads, album publishing, and authenticated music discovery.

![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white)
![Mongoose](https://img.shields.io/badge/Mongoose-ODM-880000)
![JWT](https://img.shields.io/badge/JWT-Authentication-000000?logo=jsonwebtokens)
![ImageKit](https://img.shields.io/badge/ImageKit-Audio_Storage-5A4FCF)

> **Project scope:** TuneSphere currently contains the REST backend and storage integration. It does **not** include a browser music player, frontend, playlist system, or licensed streaming distribution service.

## ✨ Features

- **Register and log in** with username or email and password.
- **JWT authentication** using an HttpOnly cookie with a seven-day token expiry.
- **Two account roles:** `user` (browse) and `artist` (browse and publish).
- **Artist-only music publishing:** Upload an audio track with a title to ImageKit and save its URL in MongoDB.
- **Audio validation:** Accept supported audio MIME types with a maximum file size of **25 MB**.
- **Album creation:** Artists can group existing tracks they own into albums; track IDs must be valid and unique.
- **Browse the catalog:** Fetch all tracks, an individual track, all albums, or an album with its songs.
- **Search and pagination:** Search tracks by title, filter by artist, and optionally paginate results.
- **Automated API tests:** Node's built-in test runner covers authentication, publishing permissions, uploads, album ownership, and search behavior.
- **Error handling:** Consistent responses for invalid IDs, unauthorized requests, upload errors, and failed cloud storage.

## 🧰 Tech stack

| Technology | Purpose |
| --- | --- |
| Node.js | JavaScript runtime |
| Express.js 5 | REST API framework |
| MongoDB + Mongoose | Users, music metadata, and album persistence |
| JSON Web Token | Signed authentication tokens |
| bcryptjs | Password hashing and verification |
| cookie-parser | Reading JWT cookies |
| Multer | In-memory multipart audio uploads |
| `@imagekit/nodejs` | Cloud audio file uploads |
| dotenv | Environment variables |
| `node --test` | API test runner |

## 🏗️ Architecture

```text
     Client / Postman / future frontend
                   |
                   v
              Express API
                   |
             Cookie + JWT
                   |
          Authentication middleware
                   |
         +---------+----------+
         |                    |
     User browsing        Artist publishing
         |                    |
     Catalog queries     Validation + Multer
         |                    |
         |                    v
         |              ImageKit storage
         |                    |
         +---------+----------+
                   |
             Mongoose models
                   |
                MongoDB
           (Users / Music / Albums)
```

### Music publishing flow

```text
Artist logs in
     |
Receives JWT in HttpOnly cookie
     |
POST /api/music/upload (multipart/form-data)
     |
Verify JWT + require artist role
     |
Validate title, file size and audio MIME type
     |
Upload file buffer to ImageKit
     |
Save returned URL, title and artist ID in MongoDB
     |
Return HTTP 201 + published track metadata
```

The API stores the **ImageKit audio URL**, not a binary audio file, in MongoDB. The current implementation uses Multer memory storage; it does not stream incoming request data directly to ImageKit.

## 📁 Repository structure

```text
TuneSphere/
├── README.md
└── backend/
    ├── .env.example
    ├── .gitignore
    ├── README.md
    ├── package.json
    ├── package-lock.json
    ├── api.test.js
    ├── server.js
    └── src/
        ├── app.js
        ├── controllers/
        │   ├── auth.controller.js
        │   └── music.controller.js
        ├── db/
        │   └── db.js
        ├── middlewares/
        │   └── auth.middleware.js
        ├── models/
        │   ├── user.model.js
        │   ├── music.model.js
        │   └── album.model.js
        ├── routes/
        │   ├── auth.routes.js
        │   └── music.routes.js
        └── services/
            └── storage.service.js
```

### Responsibilities

- **`server.js`** checks mandatory configuration, connects to MongoDB, and starts the server.
- **`src/app.js`** registers Express middleware, API routes, and centralized errors.
- **`auth.controller.js`** registers users, validates credentials, signs JWTs, and handles logout.
- **`music.controller.js`** creates tracks and albums, validates artist ownership, and queries the catalog.
- **`auth.middleware.js`** verifies cookie JWTs and enforces artist-specific publishing permissions.
- **`storage.service.js`** uploads accepted audio buffers to ImageKit.
- **`db/db.js`** establishes the Mongoose MongoDB connection.

## 🚀 Getting started

### Requirements

- A modern Node.js version and npm.
- MongoDB running locally or a MongoDB Atlas connection.
- An ImageKit account with a valid private API key.

### 1. Clone the project

```bash
git clone https://github.com/bhupendrar1/TuneSphere.git
cd TuneSphere/backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create `backend/.env` (or copy `backend/.env.example`):

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/tunesphere
JWT_SECRET=replace_with_a_long_random_secret
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_FOLDER=/music
PORT=3000
```

| Variable | Required? | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `JWT_SECRET` | Yes | Secret used for signing/verifying JWTs |
| `IMAGEKIT_PRIVATE_KEY` | Yes | ImageKit server-side private API key |
| `IMAGEKIT_FOLDER` | Optional | ImageKit destination folder |
| `PORT` | Optional | HTTP port; defaults to `3000` |
| `NODE_ENV` | Optional | When set to `production`, JWT cookies use the `Secure` flag |

**Important:** The current ImageKit SDK integration uses `IMAGEKIT_PRIVATE_KEY`. The older README's `IMAGEKIT_PUBLIC_KEY` and `IMAGEKIT_URL_ENDPOINT` configuration is **not required by the current source code**.

Never commit your `.env`, private API keys, MongoDB credentials, or JWT secret.

### 4. Run the backend

```bash
# Development, using Node.js watch mode
npm run dev

# Normal start
npm start
```

The default API base URL is:

```text
http://localhost:3000
```

The app does **not** define a root health-check route. Requests to unknown routes return `404` with `{"message":"Route not found"}`.

## 📡 API endpoints

All paths below are relative to `http://localhost:3000`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register as user or artist |
| POST | `/api/auth/login` | Public | Log in with username/email and password |
| POST | `/api/auth/logout` | Public | Clear auth cookie |
| POST | `/api/music/upload` | Artist | Upload a new track |
| POST | `/api/music/album` | Artist | Create an album using owned tracks |
| GET | `/api/music` | Signed-in user/artist | List, search, or filter tracks |
| GET | `/api/music/:musicId` | Signed-in user/artist | Get a track by ID |
| GET | `/api/music/albums` | Signed-in user/artist | List albums |
| GET | `/api/music/albums/:albumId` | Signed-in user/artist | Get one album and its tracks |

**Authentication:** Protected routes expect a JWT in the cookie named `token`, not a Bearer-token header.

### Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "artist_demo",
  "email": "artist@example.com",
  "password": "choose-a-strong-password",
  "role": "artist"
}
```

The role can be `user` or `artist`; omitting it defaults to `user`. Passwords are hashed with `bcryptjs`. Successful registration sends an HttpOnly authentication cookie and an HTTP `201` response.

> **Security caveat:** The current registration endpoint lets callers request the `artist` role directly. A production publishing service should add artist verification or approval.

### Log in

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "artist@example.com",
  "password": "choose-a-strong-password"
}
```

You can also log in with `username` instead of `email`. Both register and login return a safe user summary without the password.

### Upload a track (artist only)

Send `multipart/form-data` containing:
- `title`: the track title (maximum 200 characters).
- `music`: the audio file (maximum 25 MB).

Example with a stored JWT cookie:

```bash
curl -X POST http://localhost:3000/api/music/upload \
  -b "token=YOUR_JWT_TOKEN" \
  -F "title=My First Track" \
  -F "music=@./sample.mp3;type=audio/mpeg"
```

The current controller supports these audio MIME types:

| MIME type | Extension used in ImageKit upload |
| --- | --- |
| `audio/mpeg`, `audio/mp3` | MP3 |
| `audio/wav`, `audio/x-wav` | WAV |
| `audio/ogg` | OGG |
| `audio/flac` | FLAC |
| `audio/mp4`, `audio/x-m4a` | M4A |
| `audio/aac` | AAC |
| `audio/webm` | WebM |

MIME validation alone does not prove the file contains authentic audio. Consider file-signature validation and malware scanning before production use.

Example success response:

```json
{
  "message": "Music created successfully",
  "music": {
    "id": "YOUR_MUSIC_OBJECT_ID",
    "uri": "https://your-imagekit-host/path/to/audio",
    "title": "My First Track",
    "artist": "YOUR_ARTIST_OBJECT_ID"
  }
}
```

### Create an album (artist only)

```http
POST /api/music/album
Content-Type: application/json
Cookie: token=YOUR_JWT_TOKEN

{
  "title": "My Debut Album",
  "musics": [
    "TRACK_OBJECT_ID_1",
    "TRACK_OBJECT_ID_2"
  ]
}
```

All listed tracks must already exist and belong to the authenticated artist. Duplicate IDs, invalid IDs, empty arrays, and other artists' tracks are rejected.

### Browse and search music

```bash
# All tracks, authenticated
curl -b "token=YOUR_JWT_TOKEN" http://localhost:3000/api/music

# Search titles and return five records from page two
curl -b "token=YOUR_JWT_TOKEN" \
  "http://localhost:3000/api/music?q=love&page=2&limit=5"

# Filter by artist ID
curl -b "token=YOUR_JWT_TOKEN" \
  "http://localhost:3000/api/music?artist=ARTIST_OBJECT_ID"

# Albums
curl -b "token=YOUR_JWT_TOKEN" http://localhost:3000/api/music/albums
```

Supported query parameters:

| Parameter | Meaning | Constraints |
| --- | --- | --- |
| `q` | Case-insensitive track-title search | Up to 100 characters |
| `artist` | Filter by artist's MongoDB ObjectId | Valid 24-character ObjectId |
| `page` | 1-based page | Positive integer |
| `limit` | Records per page | Positive integer, maximum 100 |

For compatibility, **omitting both `page` and `limit` returns the full matching catalog**. Including either parameter activates pagination, using defaults of page 1 and limit 20.

## 🔐 Authentication and roles

```text
Register / Login
       |
Password hash / verification
       |
JWT signed for 7 days
       |
HttpOnly "token" cookie
       |
Authenticated request
       |
Verify JWT (HS256)
       |
Check role: user or artist
       |
Artist required for publishing
```

The cookie uses `HttpOnly`, `SameSite=Lax`, and `Secure` in production. Logout clears the browser cookie but **does not revoke an already-issued JWT server-side**.

## 🧪 API testing

Inside the `backend/` folder:

```bash
npm test
```

The repository includes `api.test.js`, which uses Node's native `node:test` runner. It exercises:

- Authentication and artist authorization.
- Password hashing and cookie creation.
- Upload validation, unsupported media types, and simulated ImageKit failures.
- Album ownership and unique-track checks.
- Invalid/missing track and album IDs.
- Literal title searching and pagination behavior.

These tests mock selected database/storage operations; they are not a complete live-MongoDB and ImageKit integration suite.

## 🔒 Security and current limitations

- Store credentials only in environment variables; never publish the ImageKit private key.
- Use HTTPS and strict browser origin/cookie policies for a production frontend.
- Artist role selection is currently self-service at registration.
- Browsing tracks/albums requires login; there is no public catalog endpoint.
- There are no endpoints for updating/deleting music or albums.
- No audio transcoding, file-signature verification, licensing checks, playback metrics, or royalty tracking is implemented.
- Uploaded audio is stored in ImageKit, while MongoDB retains its metadata and URL.
- A successful cloud upload followed by a database failure could leave an orphaned storage object; compensating cleanup would improve robustness.
- The backend contains no built-in music player or website interface.

## 🛣️ Future improvements

- React frontend and audio playback controls.
- User playlists, favorites, and listening history.
- Advanced music discovery and recommendations.
- Artist verification and content moderation.
- Search indexes and paginated album listings.
- Audio processing, upload cleanup, and streaming optimizations.
- OpenAPI/Swagger docs and integration tests.
- Rate limiting, token rotation, and deployment automation.

## 👨‍💻 Author

**Bhupendra Singh** — B.Tech, Computer Science & Engineering  
GitHub: [@bhupendrar1](https://github.com/bhupendrar1)

---

⭐ If TuneSphere is useful, consider starring the [repository](https://github.com/bhupendrar1/TuneSphere).
