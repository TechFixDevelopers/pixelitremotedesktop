/**
 * Pixel IT Connect — SQLite Database Layer
 *
 * Replaces all in-memory Maps with persistent SQLite storage.
 * Uses better-sqlite3 (synchronous API, fast, zero-config).
 */

const Database = require("better-sqlite3");
const path = require("path");
const crypto = require("crypto");

const DB_PATH = path.join(__dirname, "..", "data", "pixelit.db");

// Ensure data directory exists
const fs = require("fs");
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);

// Performance pragmas
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");

// ── Schema ──────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    token_version INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS clients (
    id TEXT PRIMARY KEY,
    mesh_node_id TEXT UNIQUE,
    name TEXT NOT NULL,
    os TEXT DEFAULT 'Unknown',
    ip TEXT,
    online INTEGER DEFAULT 0,
    last_seen TEXT,
    domain TEXT DEFAULT 'default',
    mesh_id TEXT,
    mesh_name TEXT,
    agent_version TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS consent_codes (
    session_id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    client_id TEXT NOT NULL,
    soporte_name TEXT NOT NULL,
    method TEXT NOT NULL CHECK(method IN ('email','sms')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','expired')),
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    approved_at TEXT,
    rejected_at TEXT
  );

  CREATE TABLE IF NOT EXISTS active_sessions (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    client_name TEXT NOT NULL,
    soporte_name TEXT NOT NULL,
    mesh_node_id TEXT,
    type TEXT NOT NULL DEFAULT 'Ver y controlar',
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','ended')),
    consent_method TEXT,
    consent_session_id TEXT,
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    ended_at TEXT
  );

  CREATE TABLE IF NOT EXISTS session_history (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    client_name TEXT NOT NULL,
    soporte_name TEXT NOT NULL,
    mesh_node_id TEXT,
    type TEXT,
    status TEXT,
    consent_method TEXT,
    consent_session_id TEXT,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    duration_seconds INTEGER
  );
`);

// ── Indexes ────────────────────────────────────────────────────
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_sessions_client_status ON active_sessions(client_id, status);
  CREATE INDEX IF NOT EXISTS idx_consent_status ON consent_codes(status);
  CREATE INDEX IF NOT EXISTS idx_clients_online ON clients(online);
`);

// ── Migrations (add columns to existing databases) ──────────────
const userColumns = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
if (!userColumns.includes("token_version")) {
  db.exec("ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1");
  console.log("[DB] Migration: added token_version column to users");
}

const consentColumns = db.prepare("PRAGMA table_info(consent_codes)").all().map(c => c.name);
if (!consentColumns.includes("failed_attempts")) {
  db.exec("ALTER TABLE consent_codes ADD COLUMN failed_attempts INTEGER NOT NULL DEFAULT 0");
  console.log("[DB] Migration: added failed_attempts column to consent_codes");
}

// ── Seed default admin user ─────
if (!process.env.ADMIN_PASSWORD) {
  console.error("[FATAL] ADMIN_PASSWORD environment variable is required. Set it in your .env file.");
  process.exit(1);
}

const bcrypt = require("bcryptjs");
const stmtFindAdmin = db.prepare("SELECT id FROM users WHERE username = 'carlos'");
const existingAdmin = stmtFindAdmin.get();

if (!existingAdmin) {
  const seedUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, username, password_hash, name, role)
    VALUES (?, ?, ?, ?, ?)
  `);
  const defaultHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10);
  seedUser.run(crypto.randomUUID(), "carlos", defaultHash, "Carlos Carabajal", "admin");
}

// ── Seed demo clients ────────────────────────────────────────────
const seedClients = db.prepare(`
  INSERT OR IGNORE INTO clients (id, mesh_node_id, name, os, ip, online, last_seen)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const demos = [
  ["cli-001", "node-pc01", "Recepción — PC01", "Windows 11 Pro", "192.168.1.10", 1, new Date().toISOString()],
  ["cli-002", "node-note02", "Administración — NOTE02", "Windows 10 Pro", "192.168.1.15", 1, new Date().toISOString()],
  ["cli-003", "node-pc03", "Depósito — PC03", "Windows 11 Pro", "192.168.1.22", 1, new Date().toISOString()],
  ["cli-004", null, "Gerencia — PC04", "macOS Sonoma", "192.168.1.30", 0, new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()],
  ["cli-005", null, "Ventas — NOTE05", "Windows 11 Pro", "192.168.1.45", 0, new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()],
];

const insertDemo = db.transaction(() => {
  for (const c of demos) {
    seedClients.run(...c);
  }
});
insertDemo();

// ── Prepared statements (reusable, fast) ─────────────────────────

// Users
const stmtFindUserByUsername = db.prepare("SELECT * FROM users WHERE username = ?");
const stmtUpdateTokenVersion = db.prepare("UPDATE users SET token_version = token_version + 1 WHERE id = ?");

// Clients
const stmtAllClients = db.prepare("SELECT * FROM clients ORDER BY online DESC, name ASC LIMIT 200");
const stmtClientById = db.prepare("SELECT * FROM clients WHERE id = ?");
const stmtClientByMeshNode = db.prepare("SELECT * FROM clients WHERE mesh_node_id = ?");
const stmtInsertClient = db.prepare(`INSERT OR IGNORE INTO clients (id, mesh_node_id, name, os, ip, online, last_seen, domain) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
const stmtUpdateClientOnline = db.prepare("UPDATE clients SET online = ?, last_seen = ?, updated_at = datetime('now') WHERE mesh_node_id = ?");
const stmtUpdateClientFromSync = db.prepare(`UPDATE clients SET online = 1, last_seen = ?, name = ?, os = ?, ip = ?, mesh_id = ?, mesh_name = ?, agent_version = ?, updated_at = datetime('now') WHERE mesh_node_id = ?`);
const stmtUpdateClientFromRegister = db.prepare(`UPDATE clients SET online = 1, last_seen = ?, name = ?, os = ?, ip = ?, updated_at = datetime('now') WHERE mesh_node_id = ?`);

// Consent
const stmtInsertConsent = db.prepare(`INSERT INTO consent_codes (session_id, code, email, phone, client_id, soporte_name, method, status, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`);
const stmtConsentById = db.prepare("SELECT * FROM consent_codes WHERE session_id = ?");
const stmtUpdateConsentStatus = db.prepare("UPDATE consent_codes SET status = ?, approved_at = ?, rejected_at = ? WHERE session_id = ?");
const stmtIncrementFailedAttempts = db.prepare("UPDATE consent_codes SET failed_attempts = failed_attempts + 1 WHERE session_id = ?");

// Sessions
const stmtActiveSessions = db.prepare("SELECT * FROM active_sessions WHERE status = 'active' ORDER BY started_at DESC");
const stmtSessionByIdActive = db.prepare("SELECT * FROM active_sessions WHERE id = ?");
const stmtSessionByIdHistory = db.prepare("SELECT * FROM session_history WHERE id = ?");
const stmtInsertSession = db.prepare(`INSERT INTO active_sessions (id, client_id, client_name, soporte_name, mesh_node_id, type, status, consent_method, consent_session_id, started_at) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`);
const stmtEndSession = db.prepare("UPDATE active_sessions SET status = 'ended', ended_at = ? WHERE id = ?");
const stmtMoveToHistory = db.prepare(`INSERT INTO session_history (id, client_id, client_name, soporte_name, mesh_node_id, type, status, consent_method, consent_session_id, started_at, ended_at, duration_seconds) SELECT id, client_id, client_name, soporte_name, mesh_node_id, type, status, consent_method, consent_session_id, started_at, ended_at, CAST((julianday(ended_at) - julianday(started_at)) * 86400 AS INTEGER) FROM active_sessions WHERE id = ? AND status = 'ended'`);
const stmtDeleteActiveSession = db.prepare("DELETE FROM active_sessions WHERE id = ?");
const stmtHistorySessions = db.prepare("SELECT * FROM session_history ORDER BY started_at DESC LIMIT ? OFFSET ?");
const stmtHistoryCount = db.prepare("SELECT COUNT(*) as total FROM session_history");
const stmtLinkConsent = db.prepare("UPDATE active_sessions SET consent_session_id = ?, consent_method = ? WHERE id = ?");
const stmtFindActiveByClient = db.prepare("SELECT * FROM active_sessions WHERE client_id = ? AND status = 'active'");

console.log(`[DB] SQLite initialized at ${DB_PATH}`);
console.log(`[DB] Tables ready. Default user: carlos`);

module.exports = {
  db,
  // Users
  findUserByUsername: (username) => stmtFindUserByUsername.get(username),
  updateUserTokenVersion: (userId) => stmtUpdateTokenVersion.run(userId),
  // Clients
  allClients: () => stmtAllClients.all(),
  clientById: (id) => stmtClientById.get(id),
  clientByMeshNode: (nodeId) => stmtClientByMeshNode.get(nodeId),
  upsertClient: (id, meshNodeId, name, os, ip, online, lastSeen, domain = "default") =>
    stmtInsertClient.run(id, meshNodeId, name, os, ip, online ? 1 : 0, lastSeen, domain),
  updateClientOnline: (nodeId, online, lastSeen) =>
    stmtUpdateClientOnline.run(online ? 1 : 0, lastSeen, nodeId),
  updateClientFromSync: (lastSeen, name, os, ip, meshId, meshName, agentVersion, nodeId) =>
    stmtUpdateClientFromSync.run(lastSeen, name, os, ip, meshId, meshName, agentVersion, nodeId),
  updateClientFromRegister: (lastSeen, name, os, ip, nodeId) =>
    stmtUpdateClientFromRegister.run(lastSeen, name, os, ip, nodeId),
  // Consent
  insertConsent: (sessionId, code, email, phone, clientId, soporteName, method, expiresAt) =>
    stmtInsertConsent.run(sessionId, code, email, phone, clientId, soporteName, method, expiresAt),
  consentById: (sessionId) => stmtConsentById.get(sessionId),
  updateConsentStatus: (sessionId, status, approvedAt = null, rejectedAt = null) =>
    stmtUpdateConsentStatus.run(status, approvedAt, rejectedAt, sessionId),
  incrementConsentFailedAttempts: (sessionId) =>
    stmtIncrementFailedAttempts.run(sessionId),
  // Sessions
  activeSessions: () => stmtActiveSessions.all(),
  sessionById: (id) => {
    const active = stmtSessionByIdActive.get(id);
    if (active) return active;
    return stmtSessionByIdHistory.get(id);
  },
  insertSession: (id, clientId, clientName, soporteName, meshNodeId, type, consentMethod, consentSessionId, startedAt) =>
    stmtInsertSession.run(id, clientId, clientName, soporteName, meshNodeId, type, consentMethod, consentSessionId, startedAt),
  endSession: (id, endedAt) => {
    const endSessionTx = db.transaction(() => {
      stmtEndSession.run(endedAt, id);
      stmtMoveToHistory.run(id);
      stmtDeleteActiveSession.run(id);
    });
    endSessionTx();
  },
  historySessions: (limit, offset) => stmtHistorySessions.all(limit, offset),
  historyCount: () => stmtHistoryCount.get().total,
  linkConsent: (id, consentSessionId, method) =>
    stmtLinkConsent.run(consentSessionId, method, id),
  findActiveByClient: (clientId) => stmtFindActiveByClient.get(clientId),
};
