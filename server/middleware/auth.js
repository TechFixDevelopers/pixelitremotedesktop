/**
 * JWT Authentication Middleware
 *
 * Validates Bearer token on protected routes.
 * Token is issued at POST /api/auth/login
 */

const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "pixelit-connect-jwt-secret-change-in-production";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "24h";

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token de acceso requerido" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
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
