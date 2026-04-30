/**
 * JWT Authentication Middleware
 *
 * Validates Bearer token on protected routes.
 * Token is issued at POST /api/auth/login
 */

const jwt = require("jsonwebtoken");

if (!process.env.JWT_SECRET) {
  console.error("[FATAL] JWT_SECRET environment variable is required. Set it in your .env file.");
  process.exit(1);
}
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "24h";

const db = require("../db");

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token de acceso requerido" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    // Verify token_version hasn't been revoked
    const user = db.findUserByUsername(decoded.username);
    if (!user || user.token_version !== decoded.tokenVersion) {
      return res.status(401).json({ error: "Token revocado. Volvé a iniciar sesión." });
    }
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token expirado. Volvé a iniciar sesión." });
    }
    return res.status(401).json({ error: "Token inválido" });
  }
}

module.exports = { requireAuth, JWT_SECRET, JWT_EXPIRES_IN };
