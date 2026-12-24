const User = require("../models/user.model");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const cookie = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" };

function signIn(res, user, status, message) {
  const { _id: id, username, email, role } = user;
  const token = jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie("token", token, cookie);
  res.status(status).json({ message, user: { id, username, email, role } });
}

function nonempty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

async function RegisterUser(req, res) {
  const { username, email, password, role = "user" } = req.body || {};
  if (!nonempty(username) || !nonempty(email) || !/^[^\s@]+@[^\s@]+$/.test(email.trim()) ||
      !nonempty(password) || Buffer.byteLength(password) > 72 || !["user", "artist"].includes(role)) {
    return res.status(400).json({ message: "Invalid username, email, password or role" });
  }
  const user = await User.create({
    username: username.trim(), email: email.trim(), role, password: await bcrypt.hash(password, 10)
  });
  signIn(res, user, 201, "User registered successfully");
}

async function LoginUser(req, res) {
  const { username, email, password } = req.body || {};
  const filter = {};
  if (nonempty(username)) filter.username = username.trim();
  if (nonempty(email)) filter.email = email.trim();
  if (!Object.keys(filter).length || !nonempty(password)) {
    return res.status(400).json({ message: "Provide username or email and password" });
  }
  const user = await User.findOne(filter);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  signIn(res, user, 200, "User logged in successfully");
}

function LogoutUser(req, res) {
  res.clearCookie("token", cookie);
  res.json({ message: "User logged out successfully" });
}

module.exports = { RegisterUser, LoginUser, LogoutUser };
