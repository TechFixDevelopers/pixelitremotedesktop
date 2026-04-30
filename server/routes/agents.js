/**
 * Pixel IT Connect — Agent Package Download Endpoint
 *
 * GET /api/agents/download?meshid=<deviceGroupId>&agentid=<agentId>&name=<clientName>
 * Returns a .zip containing MeshAgent.exe, meshagent.msh, and install.bat
 *
 * Requires MESH_SERVER_URL env var pointing to MeshCentral
 */

const express = require("express");
const router = express.Router();
const https = require("https");
const http = require("http");
const { pipeline } = require("stream");
const { promisify } = require("util");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const os = require("os");

const streamPipeline = promisify(pipeline);

const MESH_SERVER_URL = process.env.MESH_SERVER_URL || "https://localhost:443";

// #9: Sanitize batch metacharacters to prevent command injection
function sanitizeBatParam(str) {
  if (typeof str !== "string") return "";
  return String(str)
    .replace(/[&|<>":%\r\n]/g, "")   // strip batch metacharacters
    .replace(/\0/g, "");                // strip null bytes
}

// #21: Validate meshid/agentid format (alphanumeric + dashes only)
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

// Map platform strings to agent IDs
const AGENT_IDS = {
  "windows-x64": 2,
  "windows-x86": 1,
  "linux-x64": 6,
  "linux-x86": 5,
  "linux-arm": 25,
  "osx-x64": 12,
  "osx-arm": 13,
};

async function downloadFile(url, dest, redirectCount = 5) {
  if (redirectCount <= 0) {
    return Promise.reject(new Error("Too many redirects"));
  }

  // Validate redirect URLs stay within MeshCentral server
  const allowedOrigin = new URL(MESH_SERVER_URL).origin;

  return new Promise((resolve, reject) => {
    // Validate URL stays within allowed origin
    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.origin !== allowedOrigin) {
        return reject(new Error(`Redirect to external origin blocked: ${parsedUrl.origin}`));
      }
    } catch (e) {
      return reject(new Error(`Invalid URL: ${url}`));
    }

    const proto = url.startsWith("https") ? https : http;

    // #15: Only allow self-signed certs when explicitly enabled
    const options = {};
    if (url.startsWith("https") && process.env.MESH_ALLOW_SELF_SIGNED === "true") {
      options.rejectUnauthorized = false;
    }

    const file = fs.createWriteStream(dest);
    const req = proto.get(url, options, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close();
        fs.unlinkSync(dest);
        return downloadFile(res.headers.location, dest, redirectCount - 1).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        file.close();
        reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        return;
      }
      pipeline(res, file, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // #29: 30-second timeout
    req.setTimeout(30000, () => {
      req.destroy();
      try { fs.unlinkSync(dest); } catch (_) {}
      reject(new Error("Timeout downloading file"));
    });

    req.on("error", (err) => {
      try { fs.unlinkSync(dest); } catch (_) {}
      reject(err);
    });
  });
}

function buildInstallBat(server, domain, meshid, agentid, clientName) {
  // #9: Sanitize all user-provided values interpolated into the batch file
  const safeServer = sanitizeBatParam(server);
  const safeDomain = sanitizeBatParam(domain);
  const safeMeshid = sanitizeBatParam(meshid);
  const safeAgentid = sanitizeBatParam(String(agentid));
  const safeClientName = sanitizeBatParam(clientName || "");
  const safeApiUrl = sanitizeBatParam(process.env.API_URL || "http://localhost:3002");

  return `@echo off
REM ============================================================
REM Pixel IT Connect — Agent Installer (Permanent Install)
REM ============================================================
REM Run as Administrator
REM ============================================================

setlocal enabledelayedexpansion

set "SERVER=${safeServer}"
set "DOMAIN=${safeDomain}"
set "MESHID=${safeMeshid}"
set "AGENTID=${safeAgentid}"
set "CLIENTNAME=${safeClientName}"
set "API_URL=${safeApiUrl}"

set "TEMP_DIR=%TEMP%\\pixelit-agent-install"

echo [PIXEL IT] Preparing installation...
echo.

if exist "%TEMP_DIR%" rmdir /s /q "%TEMP_DIR%"
mkdir "%TEMP_DIR%"

REM Download agent binary
echo [1/3] Downloading agent binary...
powershell -Command "Invoke-WebRequest -Uri '%SERVER%/%DOMAIN%/agent.ashx?id=%AGENTID%&meshid=%MESHID%' -OutFile '%TEMP_DIR%\\MeshAgent.exe' -UseBasicParsing"
if not exist "%TEMP_DIR%\\MeshAgent.exe" (
    echo [ERROR] Failed to download agent binary
    pause
    exit /b 1
)
echo     OK

REM Download .msh config
echo [2/3] Downloading device group configuration...
powershell -Command "Invoke-WebRequest -Uri '%SERVER%/%DOMAIN%/meshsettings?id=%MESHID%' -OutFile '%TEMP_DIR%\\meshagent.msh' -UseBasicParsing"
if not exist "%TEMP_DIR%\\meshagent.msh" (
    echo [ERROR] Failed to download configuration
    pause
    exit /b 1
)
echo     OK

REM Install as permanent service
echo [3/3] Installing agent as permanent service...
"%TEMP_DIR%\\MeshAgent.exe" -fullinstall --copy-msh=1
if errorlevel 1 (
    echo [ERROR] Installation failed
    pause
    exit /b 1
)

echo.
echo [PIXEL IT] Agent installed successfully!
echo The agent will start automatically on system boot.
echo.

rmdir /s /q "%TEMP_DIR%"
pause`;
}

// ── GET /api/agents/download ──────────────────────────────────
router.get("/download", async (req, res) => {
  const { meshid, agentid = "2", clientName = "" } = req.query;
  // #33: Use env var for domain
  const domain = process.env.MESH_DOMAIN || "default";

  if (!meshid) {
    return res.status(400).json({ error: "meshid is required" });
  }

  // #21: Validate meshid and agentid format
  if (!SAFE_ID_REGEX.test(meshid)) {
    return res.status(400).json({ error: "Invalid meshid format" });
  }
  if (!SAFE_ID_REGEX.test(String(agentid))) {
    return res.status(400).json({ error: "Invalid agentid format" });
  }

  const server = MESH_SERVER_URL;
  const baseUrl = `${server}/${domain}`;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "pixelit-agent-"));

  try {
    const agentPath = path.join(tempDir, "MeshAgent.exe");
    const mshPath = path.join(tempDir, "meshagent.msh");
    const batPath = path.join(tempDir, "install.bat");

    console.log(`[AGENT DOWNLOAD] meshid=${meshid}, agentid=${agentid}`);

    // Download agent binary
    const agentUrl = `${baseUrl}/agent.ashx?id=${agentid}&meshid=${meshid}`;
    await downloadFile(agentUrl, agentPath);

    // Download .msh file
    const mshUrl = `${baseUrl}/meshsettings?id=${meshid}`;
    await downloadFile(mshUrl, mshPath);

    // Generate install script
    const installBat = buildInstallBat(server, domain, meshid, parseInt(agentid), clientName);
    fs.writeFileSync(batPath, installBat, "utf8");

    // Create ZIP using PowerShell on Windows
    const zipPath = path.join(tempDir, "PixelIT-Agent.zip");

    if (process.platform === "win32") {
      const escapedAgent = agentPath.replace(/'/g, "''");
      const escapedMsh = mshPath.replace(/'/g, "''");
      const escapedBat = batPath.replace(/'/g, "''");
      const escapedZip = zipPath.replace(/'/g, "''");

      const ps = `
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenWrite('${escapedZip}')
@(
  @{n='MeshAgent.exe';p='${escapedAgent}'},
  @{n='meshagent.msh';p='${escapedMsh}'},
  @{n='install.bat';p='${escapedBat}'}
) | ForEach-Object {
  $entry = $zip.CreateEntry($_.n)
  $stream = $entry.Open()
  $bytes = [System.IO.File]::ReadAllBytes($_.p)
  $stream.Write($bytes, 0, $bytes.Length)
  $stream.Close()
}
$zip.Dispose()
`;

      const { execSync } = require("child_process");
      execSync(`powershell -Command "${ps}"`, { stdio: "pipe" });
    } else {
      // #14: Non-Windows — return clear error instead of corrupt output
      try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (_) {}
      return res.status(501).json({ error: "Agent package generation only supported on Windows" });
    }

    // Stream zip to response
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename=PixelIT-Agent-${clientName || "install"}.zip`);
    fs.createReadStream(zipPath).pipe(res);

    // Cleanup temp after response closes
    res.on("close", () => {
      try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (_) {}
    });

  } catch (err) {
    console.error(`[AGENT DOWNLOAD ERROR] ${err.message}`);
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (_) {}
    res.status(500).json({ error: "Failed to build agent package", details: err.message });
  }
});

// ── GET /api/agents/types ──────────────────────────────────────
router.get("/types", (req, res) => {
  res.json({
    agentIds: AGENT_IDS,
    platforms: [
      { id: 1, name: "Windows 32-bit" },
      { id: 2, name: "Windows 64-bit" },
      { id: 5, name: "Linux 32-bit" },
      { id: 6, name: "Linux 64-bit" },
      { id: 25, name: "Linux ARM" },
      { id: 12, name: "macOS Intel" },
      { id: 13, name: "macOS Apple Silicon" },
    ],
  });
});

module.exports = router;
