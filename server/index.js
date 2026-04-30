require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { requireAuth } = require("./middleware/auth");
const authRoutes = require("./routes/auth");
const consentRoutes = require("./routes/consent");
const sessionsRoutes = require("./routes/sessions");
const clientsRoutes = require("./routes/clients");
const agentsRoutes = require("./routes/agents");

const app = express();
const PORT = process.env.API_PORT || 3002;

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));
app.use(express.json({ limit: "1mb" }));

// Health check (no auth needed)
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "pixelit-connect-api", timestamp: new Date().toISOString() });
});

// Rate limiting on login and consent verify
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: "Too many attempts, please try again later." },
});
app.use("/api/auth/login", authLimiter);

// Auth routes (public — no auth needed for login)
app.use("/api/auth", authRoutes);

app.use("/api/consent/verify", authLimiter);

// ── Public routes (no auth — called by remote agents) ──
app.use("/api/clients", clientsRoutes.publicRouter);

// ── Protected routes ──────────────────────────────────
app.use("/api/consent", requireAuth, consentRoutes);
app.use("/api/sessions", requireAuth, sessionsRoutes);
app.use("/api/clients", requireAuth, clientsRoutes.router);
app.use("/api/agents", requireAuth, agentsRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Ruta no encontrada", path: req.originalUrl });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${err.message}`);
  res.status(500).json({ error: "Error interno del servidor" });
});

app.listen(PORT, () => {
  console.log(`Pixel IT Connect API running on http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log(`Auth:  http://localhost:${PORT}/api/auth/login`);
});

module.exports = app;
