// Allow self-signed certs for dev (MeshCentral uses self-signed)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

/**
 * Pixel IT Connect — Sync Test
 * Run from: D:\Dev\pixelit-remote\server
 */

// Load .env from project root
require("dotenv").config({ path: require("path").join(__dirname, "..", "..", ".env") });

const API_URL = process.env.API_URL || "http://localhost:3002";
const PLUGIN_URL = "http://127.0.0.1:3456"; // Plugin local HTTP server (no SSL)
const MESH_SERVER_URL = process.env.MESH_SERVER_URL || "https://localhost:443"; // Full MeshCentral URL

async function testSync() {
  console.log("Pixel IT Connect — Sync Test");
  console.log("==========================\n");
  console.log(`API URL:      ${API_URL}`);
  console.log(`Plugin URL:   ${PLUGIN_URL}`);
  console.log(`MeshCentral:  ${MESH_SERVER_URL}\n`);

  // 1. Check API health
  console.log("[1/4] Checking API health...");
  try {
    const health = await fetch(`${API_URL}/api/health`);
    const healthData = await health.json();
    console.log(`    OK: ${healthData.status} | ${healthData.service}`);
  } catch (e) {
    console.error(`    FAIL: API not reachable at ${API_URL}`);
    console.error("    Start API with: node index.js");
    process.exit(1);
  }

  // 2. Check MeshCentral plugin health (local HTTP server)
  console.log("\n[2/4] Checking MeshCentral agent sync plugin...");
  try {
    const mcHealth = await fetch(`${PLUGIN_URL}/health`);
    if (mcHealth.ok) {
      const data = await mcHealth.json();
      console.log(`    OK: ${data.plugin} (listening on port 3456)`);
    } else {
      console.error(`    FAIL: Plugin returned ${mcHealth.status}`);
      console.error("    Make sure MeshCentral is running with the plugin loaded");
    }
  } catch (e) {
    console.error(`    FAIL: Plugin not reachable at ${PLUGIN_URL}`);
    console.error("    Is MeshCentral running? Is the plugin loaded?");
  }

  // 3. Fetch meshes via our API proxy
  console.log("\n[3/4] Fetching device groups from MeshCentral...");
  try {
    const meshesRes = await fetch(`${API_URL}/api/clients/meshes`, {
      rejectUnauthorized: false,
    });
    const meshesData = await meshesRes.json();
    if (meshesData.meshes) {
      console.log(`    Found ${meshesData.count} device groups:`);
      meshesData.meshes.forEach((m) => {
        console.log(`      - ${m.id}: ${m.name} (type: ${m.mtype})`);
      });
    } else {
      console.error("    FAIL:", meshesData.error || "Unknown error");
    }
  } catch (e) {
    console.error("    FAIL:", e.message);
  }

  // 4. Run sync
  console.log("\n[4/4] Running agent sync...");
  try {
    const syncRes = await fetch(`${API_URL}/api/clients/sync`, {
      rejectUnauthorized: false,
    });
    const syncData = await syncRes.json();
    if (syncData.error) {
      console.error(`    FAIL: ${syncData.error}`);
      if (syncData.details) console.error(`    Details: ${syncData.details}`);
    } else {
      console.log(`    OK: Synced ${syncData.synced} agents from MeshCentral`);
      console.log(`    Total clients in store: ${syncData.count}`);
      if (syncData.clients && syncData.clients.length > 0) {
        console.log("    Connected clients:");
        syncData.clients
          .filter((c) => c.online)
          .forEach((c) => {
            console.log(`      - ${c.name} | ${c.os} | ${c.ip || "no IP"} | nodeId: ${c.meshNodeId}`);
          });
      }
    }
  } catch (e) {
    console.error("    FAIL:", e.message);
  }

  console.log("\nDone.");
}

testSync();
