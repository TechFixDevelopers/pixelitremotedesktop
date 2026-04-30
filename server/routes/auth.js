const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { JWT_SECRET, JWT_EXPIRES_IN } = require("../middleware/auth");

// Generate a proper bcrypt hash at module load for constant-time comparison on failed login
const DUMMY_HASH = bcrypt.hashSync("dummy-for-constant-time-comparison", 10);

// ── POST /api/auth/login
router.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Usuario y contraseña requeridos" });
  }

  const user = db.findUserByUsername(username);

  if (!user) {
    // Still run bcrypt to maintain constant time and prevent enumeration
    bcrypt.compareSync(password, DUMMY_HASH);
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }

  const valid = bcrypt.compareSync(password, user.password_hash);

  if (!valid) {
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }

  const token = jwt.sign(
    {
      userId: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      tokenVersion: user.token_version,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
    },
    expiresIn: JWT_EXPIRES_IN,
  });
});

// ── GET /api/auth/verify
router.get("/verify", (req, res) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token requerido" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    // Verify token hasn't been revoked (token_version mismatch)
    const user = db.findUserByUsername(decoded.username);
    if (!user || user.token_version !== decoded.tokenVersion) {
      return res.status(401).json({ valid: false, error: "Token revocado" });
    }

    res.json({
      valid: true,
      user: {
        userId: decoded.userId,
        username: decoded.username,
        name: decoded.name,
        role: decoded.role,
      },
    });
  } catch {
    res.status(401).json({ valid: false, error: "Token inválido o expirado" });
  }
});

module.exports = router;
