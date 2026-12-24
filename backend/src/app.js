const express = require("express");
const multer = require("multer");
const app = express();
const mongoose = require("mongoose");

app.get("/", (req, res) => res.json({ service: "TuneSphere API", health: "/health" }));
app.get("/health", (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? "ok" : "unavailable" });
});

app.use(express.json());
app.use(require("cookie-parser")());
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/music", require("./routes/music.routes"));
app.use((req, res) => res.status(404).json({ message: "Route not found" }));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof multer.MulterError) {
    return res.status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ message: err.message });
  }
  if (err.code === 11000) return res.status(409).json({ message: "User already exists" });
  if (err.status === 413) return res.status(413).json({ message: "Request too large" });
  if (err.status === 400 || ["ValidationError", "CastError"].includes(err.name)) {
    return res.status(400).json({ message: "Invalid request" });
  }
  console.error("Request failed", err.name, err.code);
  res.status(500).json({ message: "Internal server error" });
});

module.exports = app;
