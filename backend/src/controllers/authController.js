const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { AppError } = require("../middleware/errorHandler");

function signToken(user) {
  const secret = process.env.JWT_SECRET || "dev_jwt_secret";
  return jwt.sign({ id: user.id, name: user.name, email: user.email }, secret, {
    expiresIn: "7d"
  });
}

async function signup(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return next(new AppError("Name, email, and password are required", 400));
    }
    if (String(password).length < 6) {
      return next(new AppError("Password must be at least 6 characters", 400));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [
      normalizedEmail
    ]);
    if (existing.length > 0) {
      return next(new AppError("Email is already registered", 409));
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [String(name).trim(), normalizedEmail, passwordHash]
    );

    const user = { id: result.insertId, name: String(name).trim(), email: normalizedEmail };
    const token = signToken(user);
    req.log.info({ userId: user.id }, "New user registered");
    return res.status(201).json({ success: true, token, user });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new AppError("Email and password are required", 400));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const [rows] = await pool.query(
      "SELECT id, name, email, password_hash FROM users WHERE email = ?",
      [normalizedEmail]
    );
    if (rows.length === 0) {
      return next(new AppError("Invalid email or password", 401));
    }

    const userRow = rows[0];
    const isMatch = await bcrypt.compare(String(password), userRow.password_hash);
    if (!isMatch) {
      return next(new AppError("Invalid email or password", 401));
    }

    const user = { id: userRow.id, name: userRow.name, email: userRow.email };
    const token = signToken(user);
    req.log.info({ userId: user.id }, "User logged in");
    return res.status(200).json({ success: true, token, user });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, created_at FROM users WHERE id = ?",
      [req.user.id]
    );
    if (rows.length === 0) return next(new AppError("User not found", 404));
    return res.status(200).json({ success: true, user: rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res) {
  req.log.info({ userId: req.user.id }, "User logged out");
  return res.status(200).json({ success: true, message: "Logged out successfully" });
}

module.exports = { signup, login, me, logout };
