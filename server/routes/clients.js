const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const db = require("../db");

// ── GET /api/clients
router.get("/", (req, res) => {
  const { search, filter, limit = 50 } = req.query;

  let result = db.allClients();

  if (search) {
    const q = search.toLowerCase();
    result = result.filter(
      (c) => c.name.toLowerCase().includes(q) || c.os.toLowerCase().includes(q)
    );
  }

  if (filter) {
    if (filter === "online") result = result.filter((c) => c.online);
    if (filter === "offline") result = result.filter((c) => !c.online);
    if (filter === "Windows") result = result.filter((c) => c.os.includes("Windows"));
    if (filter === "macOS") result = result.filter((c) => c.os.includes("macOS"));
  }

  res.json({
    clients: result.slice(0, Number(limit)).map(mapClient),
    count: result.length,
    online: result.filter((c) => c.online).length,
    offline: result.filter((c) => !c.online).length,
  });
});

// ── GET /api/clients/online
router.get("/online", (req, res) => {
  const online = db.allClients().filter((c) => c.online).map(mapClient);
  res.json({ clients: online, count: online.length });
});

// ── GET /api/clients/:id
router.get("/:id", (req, res) => {
  const client = db.clientById(req.params.id);
  if (!client) return res.status(404).json({ error: "Cliente no encontrado" });
  res.json(mapClient(client));
});

// ── POST /api/clients/register
router.post("/register", (req, res) => {
  const { nodeId, name, os, ip, domain } = req.body;

  if (!nodeId || !name) {
    return res.status(400).json({ error: "nodeId and name are required" });
  }

  const existing = db.clientByMeshNode(nodeId);
  const clientId = existing ? existing.id : `cli-${crypto.randomInt(1000, 9999)}`;

  db.upsertClient(
    clientId,
    nodeId,
    name,
    os || "Unknown",
    ip || null,
    true,
    new Date().toISOString(),
    domain || "default"
  );

  console.log(`[CLIENT REGISTERED] ${clientId} | Node: ${nodeId} | ${name}`);

  res.json({ id: clientId, registered: true, online: true });
});

// ── POST /api/clients/heartbeat
router.post("/heartbeat", (req, res) => {
  const { nodeId } = req.body;

  const client = db.clientByMeshNode(nodeId);
  if (client) {
    const now = new Date().toISOString();
    db.updateClientOnline(nodeId, true, now);
    return res.json({ ok: true, lastSeen: now });
  }

  res.status(404).json({ error: "Cliente no encontrado" });
});

// ── POST /api/clients/offline
router.post("/offline", (req, res) => {
  const { nodeId } = req.body;

  const client = db.clientByMeshNode(nodeId);
  if (client) {
    const now = new Date().toISOString();
    db.updateClientOnline(nodeId, false, now);
    console.log(`[CLIENT OFFLINE] ${client.id} | ${client.name}`);
    return res.json({ ok: true, lastSeen: now });
  }

  res.status(404).json({ error: "Cliente no encontrado" });
});

// ── GET /api/clients/sync
router.get("/sync", async (req, res) => {
  const PLUGIN_URL = process.env.MESH_AGENT_SYNC_URL || "http://127.0.0.1:3456";

  try {
    const url = `${PLUGIN_URL}/agents`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Agent sync returned ${response.status}`);
    }

    const data = await response.json();
    const meshAgents = data.agents || [];

    for (const agent of meshAgents) {
      const existing = db.clientByMeshNode(agent.nodeId);
      const clientId = existing ? existing.id : `cli-${crypto.randomInt(1000, 9999)}`;

      if (existing) {
        db.updateClientFromSync(
          agent.connectedAt || new Date().toISOString(),
          agent.name || "Unknown",
          mapPlatformToOS(agent.platform),
          agent.ip || null,
          agent.meshId || null,
          agent.meshName || null,
          agent.agentVersion || null,
          agent.nodeId
        );
      } else {
        db.upsertClient(
          clientId,
          agent.nodeId,
          agent.name || "Unknown",
          mapPlatformToOS(agent.platform),
          agent.ip || null,
          true,
          agent.connectedAt || new Date().toISOString(),
          "default"
        );
      }
    }

    // Mark agents not in MeshCentral as offline
    const meshNodeIds = new Set(meshAgents.map((a) => a.nodeId));
    const allClients = db.allClients();
    for (const client of allClients) {
      if (client.mesh_node_id && !meshNodeIds.has(client.mesh_node_id) && client.online) {
        db.updateClientOnline(client.mesh_node_id, false, new Date().toISOString());
      }
    }

    res.json({
      synced: meshAgents.length,
      clients: db.allClients().map(mapClient),
      count: db.allClients().length,
    });
  } catch (err) {
    console.error(`[CLIENT SYNC ERROR] ${err.message}`);
    res.status(500).json({ error: "Sync failed", details: err.message });
  }
});

// ── GET /api/clients/meshes
router.get("/meshes", async (req, res) => {
  const PLUGIN_URL = process.env.MESH_AGENT_SYNC_URL || "http://127.0.0.1:3456";

  try {
    const url = `${PLUGIN_URL}/meshes`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`MeshCentral plugin returned ${response.status}`);
    }

    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch meshes", details: err.message });
  }
});

function mapClient(c) {
  return {
    id: c.id,
    name: c.name,
    os: c.os,
    ip: c.ip,
    online: !!c.online,
    lastSeen: c.last_seen,
    meshNodeId: c.mesh_node_id,
    meshId: c.mesh_id,
    meshName: c.mesh_name,
    agentVersion: c.agent_version,
  };
}

function mapPlatformToOS(platformType) {
  const map = {
    1: "Windows",
    2: "Linux",
    3: "macOS",
    4: "FreeBSD",
    5: "Windows",
    6: "Linux",
    7: "macOS",
  };
  return map[platformType] || "Unknown";
}

module.exports = router;
