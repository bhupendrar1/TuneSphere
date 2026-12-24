const router = require("express").Router();
const music = require("../controllers/music.controller");
const multer = require("multer");
const { authArtist, authUser } = require("../middlewares/auth.middleware");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 25 * 1024 * 1024, fields: 5, fieldSize: 4096 }
}).single("music");

router.use(authUser);
router.post("/upload", authArtist, (req, res, next) => {
  upload(req, res, err => {
    if (err && !(err instanceof multer.MulterError)) {
      return res.status(400).json({ message: "Invalid multipart upload" });
    }
    next(err);
  });
}, music.createMusic);
router.post("/album", authArtist, music.createAlbum);
router.get("/", music.getAllMusics);
router.get("/albums", music.getAllAlbums);
router.get("/albums/:albumId", music.getAlbumById);
router.get("/:musicId", music.getMusicById);

module.exports = router;
