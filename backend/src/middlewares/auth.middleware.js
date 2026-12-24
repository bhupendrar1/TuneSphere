const jwt = require("jsonwebtoken");

function authUser(req, res, next) {
  try {
    req.user = jwt.verify(req.cookies.token, process.env.JWT_SECRET, {
      algorithms: ["HS256"], maxAge: "7d"
    });
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
  if (!["user", "artist"].includes(req.user.role)) {
    return res.status(403).json({ message: "Forbidden" });
  }
  next();
}

function authArtist(req, res, next) {
  if (req.user.role !== "artist") {
    return res.status(403).json({ message: "Only artists can publish music" });
  }
  next();
}

module.exports = { authUser, authArtist };
