const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const db = require("../db");

function generateSessionId() {
  return crypto.randomUUID();
}

// ── GET /api/sessions/active
router.get("/active", (req, res) => {
  const sessions = db.activeSessions();

  const result = sessions.map((s) => ({
    id: s.id,
    clientId: s.client_id,
    clientName: s.client_name,
    soporteName: s.soporte_name,
    startedAt: s.started_at,
    duration: s.started_at
      ? Math.floor((Date.now() - new Date(s.started_at).getTime()) / 1000)
      : 0,
    type: s.type,
    status: s.status,
    meshNodeId: s.mesh_node_id,
  }));

  res.json({ sessions: result, count: result.length });
});

// ── GET /api/sessions/history
router.get("/history", (req, res) => {
  const { limit = 50, offset = 0 } = req.query;
  const total = db.historyCount();
  const sessions = db.historySessions(Number(limit), Number(offset));

  const result = sessions.map((s) => ({
    id: s.id,
    clientId: s.client_id,
    clientName: s.client_name,
    soporteName: s.soporte_name,
    startedAt: s.started_at,
    endedAt: s.ended_at,
    duration: s.duration_seconds,
    type: s.type,
    status: s.status,
    consentMethod: s.consent_method,
    meshNodeId: s.mesh_node_id,
  }));

  res.json({
    sessions: result,
    total,
    limit: Number(limit),
    offset: Number(offset),
  });
});

// ── POST /api/sessions/start
router.post("/start", (req, res) => {
  const { clientId, clientName, soporteName, meshNodeId, consentMethod, consentSessionId } = req.body;

  if (!clientId || !clientName) {
    return res.status(400).json({ error: "clientId and clientName are required" });
  }

  // Check if already active session for this client
  const existing = db.findActiveByClient(clientId);

  if (existing) {
    return res.status(409).json({
      error: "Ya existe una sesión activa con este cliente",
      sessionId: existing.id,
    });
  }

  const sessionId = generateSessionId();
  const startedAt = new Date().toISOString();

  db.insertSession(
    sessionId,
    clientId,
    clientName,
    soporteName || "Carlos Carabajal",
    meshNodeId || null,
    "Ver y controlar",
    consentMethod || null,
    consentSessionId || null,
    startedAt
  );

  console.log(`[SESSION STARTED] ${sessionId} | Client: ${clientName} | Soporte: ${soporteName || "Carlos Carabajal"}`);

  res.json({
    sessionId,
    clientId,
    status: "active",
    startedAt,
  });
});

// ── POST /api/sessions/end
router.post("/end", (req, res) => {
  const { sessionId } = req.body;
  const session = db.sessionById(sessionId);

  if (!session) {
    return res.status(404).json({ error: "Sesión no encontrada" });
  }

  const endedAt = new Date().toISOString();
  db.endSession(sessionId, endedAt);

  // Calculate duration
  const startedAt = new Date(session.started_at).getTime();
  const duration = Math.floor((new Date(endedAt).getTime() - startedAt) / 1000);

  console.log(`[SESSION ENDED] ${sessionId} | Client: ${session.client_name}`);

  res.json({
    sessionId,
    status: "ended",
    endedAt,
    duration,
  });
});

// ── GET /api/sessions/:sessionId
router.get("/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  const session = db.sessionById(sessionId);

  if (!session) {
    return res.status(404).json({ error: "Sesión no encontrada" });
  }

  res.json({
    id: session.id,
    clientId: session.client_id,
    clientName: session.client_name,
    soporteName: session.soporte_name,
    meshNodeId: session.mesh_node_id,
    type: session.type,
    status: session.status,
    startedAt: session.started_at,
    endedAt: session.ended_at,
    consentMethod: session.consent_method,
    consentSessionId: session.consent_session_id,
  });
});

// ── POST /api/sessions/link-consent
router.post("/link-consent", (req, res) => {
  const { sessionId, consentSessionId, method } = req.body;
  const session = db.sessionById(sessionId);

  if (!session) {
    return res.status(404).json({ error: "Sesión no encontrada" });
  }

  db.linkConsent(sessionId, consentSessionId, method);

  res.json({ linked: true, sessionId, consentSessionId, method });
});

// ── GET /api/sessions/:sessionId/connect
router.get("/:sessionId/connect", (req, res) => {
  const { sessionId } = req.params;
  const session = db.sessionById(sessionId);

  if (!session) {
    return res.status(404).json({ error: "Sesión no encontrada" });
  }

  if (session.status !== "active") {
    return res.status(400).json({ error: `Sesión ${session.status}` });
  }

  const meshNodeId = session.mesh_node_id;
  if (!meshNodeId) {
    return res.status(400).json({ error: "Sesión sin nodo MeshCentral asignado" });
  }

  const meshWebUrl = process.env.MESH_WEB_URL || "https://localhost:443";
  const deviceUrl = `${meshWebUrl}/default/?gotonode=${encodeURIComponent(meshNodeId)}&viewmode=10&hide=31`;

  res.json({
    sessionId,
    clientName: session.client_name,
    soporteName: session.soporte_name,
    meshNodeId,
    meshWebUrl,
    deviceUrl,
    instructions: "Abrí esta URL en una pestaña nueva. Si no estás logueado en MeshCentral, iniciá sesión con tus credenciales de admin.",
  });
});

module.exports = router;
