const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const { sendConsentEmail, sendApprovalNotification } = require("../services/email");
const db = require("../db");

// Generate 6-digit code
function generateCode() {
  return crypto.randomInt(100000, 999999).toString();
}

// Generate session ID
function generateSessionId() {
  return crypto.randomUUID();
}

// ── POST /api/consent/send-email
router.post("/send-email", async (req, res) => {
  const { email, clientId, soporteName = "Soporte Pixel IT" } = req.body;

  if (!email || !clientId) {
    return res.status(400).json({ error: "email and clientId are required" });
  }

  const code = generateCode();
  const sessionId = generateSessionId();
  const expiresAt = Date.now() + 15 * 60 * 1000; // 15 min

  db.insertConsent(sessionId, code, email, null, clientId, soporteName, "email", expiresAt);

  // Send real email via Resend
  const result = await sendConsentEmail({
    to: email,
    code,
    soporteName,
    expiresInMinutes: 15,
  });

  if (!result.ok) {
    console.error(`[Consent email failed] ${result.error}`);
  }

  console.log(`[CONSENT REQUEST] Email: ${email} | Code: ${code} | Session: ${sessionId}`);

  res.json({
    sessionId,
    message: `Código enviado a ${email}`,
    expiresIn: 900,
    ...(process.env.SHOW_CODE === "true"
      ? { _demo_code: code }
      : {}),
  });
});

// ── POST /api/consent/send-sms
router.post("/send-sms", (req, res) => {
  const { phone, clientId, soporteName = "Soporte Pixel IT" } = req.body;

  if (!phone || !clientId) {
    return res.status(400).json({ error: "phone and clientId are required" });
  }

  const code = generateCode();
  const sessionId = generateSessionId();
  const expiresAt = Date.now() + 15 * 60 * 1000;

  db.insertConsent(sessionId, code, null, phone, clientId, soporteName, "sms", expiresAt);

  // TODO: Integrate SMS provider (Twilio)
  console.log(`[SMS CONSENT] To: ${phone} | Code: ${code} | Session: ${sessionId}`);

  res.json({
    sessionId,
    message: `Código enviado a ${phone}`,
    expiresIn: 900,
  });
});

// ── POST /api/consent/verify
router.post("/verify", async (req, res) => {
  const { sessionId, code } = req.body;

  if (!sessionId || !code) {
    return res.status(400).json({ error: "sessionId and code are required" });
  }

  const consent = db.consentById(sessionId);

  if (!consent) {
    return res.status(404).json({ error: "Sesión no encontrada" });
  }

  if (Date.now() > consent.expires_at) {
    db.updateConsentStatus(sessionId, "expired");
    return res.status(410).json({ error: "Código expirado. Solicitá uno nuevo." });
  }

  if (consent.status !== "pending") {
    return res.status(409).json({ error: `Sesión ya ${consent.status}` });
  }

  if (consent.code !== code) {
    return res.status(401).json({ error: "Código incorrecto" });
  }

  // Approve
  const now = new Date().toISOString();
  db.updateConsentStatus(sessionId, "approved", now, null);

  console.log(`[CONSENT APPROVED] Session: ${sessionId} | Method: ${consent.method}`);

  // Send approval notification email
  if (consent.email) {
    await sendApprovalNotification({
      to: consent.email,
      soporteName: consent.soporte_name,
      clientName: consent.client_id,
    });
  }

  res.json({
    approved: true,
    sessionId,
    clientId: consent.client_id,
    method: consent.method,
  });
});

// ── POST /api/consent/reject
router.post("/reject", (req, res) => {
  const { sessionId } = req.body;
  const consent = db.consentById(sessionId);

  if (!consent) {
    return res.status(404).json({ error: "Sesión no encontrada" });
  }

  const now = new Date().toISOString();
  db.updateConsentStatus(sessionId, "rejected", null, now);

  res.json({ rejected: true, sessionId });
});

// ── GET /api/consent/status/:sessionId
router.get("/status/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  const consent = db.consentById(sessionId);

  if (!consent) {
    return res.status(404).json({ error: "Sesión no encontrada" });
  }

  let status = consent.status;
  if (status === "pending" && Date.now() > consent.expires_at) {
    db.updateConsentStatus(sessionId, "expired");
    status = "expired";
  }

  res.json({
    sessionId,
    status,
    method: consent.method,
    clientId: consent.client_id,
    createdAt: consent.created_at,
    expiresAt: consent.expires_at,
  });
});

// ── GET /api/consent/poll/:sessionId
router.get("/poll/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  const consent = db.consentById(sessionId);

  if (!consent) {
    return res.status(404).json({ error: "Sesión no encontrada" });
  }

  if (consent.status === "pending" && Date.now() > consent.expires_at) {
    db.updateConsentStatus(sessionId, "expired");
    return res.json({ status: "expired", sessionId });
  }

  if (consent.status === "pending") {
    return res.json({ status: "pending", sessionId });
  }

  res.json({
    status: consent.status,
    sessionId,
    clientId: consent.client_id,
    method: consent.method,
    approvedAt: consent.approved_at,
    rejectedAt: consent.rejected_at,
  });
});

module.exports = router;
