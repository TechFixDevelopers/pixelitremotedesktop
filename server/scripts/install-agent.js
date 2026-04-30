/**
 * Pixel IT Connect — Agent Installer Package Generator
 *
 * Creates a downloadable .zip containing:
 *   - MeshAgent.exe (the binary)
 *   - meshagent.msh (device group configuration)
 *   - install.bat (installation script)
 *
 * Usage:
 *   node install-agent.js [options]
 *
 * Options:
 *   --server      MeshCentral server URL (e.g. https://localhost:443)
 *   --domain      Domain ID (default: "default")
 *   --meshid      Device group ID (required)
 *   --agentid     Agent binary ID (default: 2 = Windows x64)
 *   --output      Output zip path (default: ./agent-package.zip)
 *   --api-url     Our API server URL for post-registration callback
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { pipeline } = require('stream');
const { promisify } = require('util');
const crypto = require('crypto');

const streamPipeline = promisify(pipeline);

// Default agent IDs:
// 1 = Windows x86
// 2 = Windows x64
// 3 = MeshService x86
// 4 = MeshService x64
// 5 = Linux x86
// 6 = Linux x64

const AGENT_IDS = {
  'win32-x86': 1,
  'win32-x64': 2,
  'windows-x86': 1,
  'windows-x64': 2,
  'linux-x86': 5,
  'linux-x64': 6,
  'linux-arm': 25,
  'osx-x64': 12,
  'osx-arm': 13,
};

const platform = process.platform;
const arch = process.arch;

function getDefaultAgentId() {
  if (platform === 'win32') {
    return arch === 'x64' ? 2 : 1;
  }
  if (platform === 'linux') {
    if (arch === 'x64') return 6;
    if (arch === 'arm') return 25;
  }
  if (platform === 'darwin') {
    return arch === 'arm64' ? 13 : 12;
  }
  return 2; // default to win32-x64
}

function parseArgs() {
  const args = {
    server: 'https://localhost:443',
    domain: 'default',
    meshid: null,
    agentid: getDefaultAgentId(),
    output: './agent-package.zip',
    apiUrl: 'http://localhost:3002',
  };

  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--server' && argv[i + 1]) args.server = argv[++i];
    else if (argv[i] === '--domain' && argv[i + 1]) args.domain = argv[++i];
    else if (argv[i] === '--meshid' && argv[i + 1]) args.meshid = argv[++i];
    else if (argv[i] === '--agentid' && argv[i + 1]) args.agentid = parseInt(argv[++i]);
    else if (argv[i] === '--output' && argv[i + 1]) args.output = argv[++i];
    else if (argv[i] === '--api-url' && argv[i + 1]) args.apiUrl = argv[++i];
    else if (argv[i] === '--help') {
      console.log('Usage: node install-agent.js [options]');
      console.log('Options:');
      console.log('  --server     MeshCentral server URL');
      console.log('  --domain     Domain ID (default: default)');
      console.log('  --meshid     Device group ID (required)');
      console.log('  --agentid    Agent binary ID (default: auto-detect)');
      console.log('  --output     Output zip path');
      console.log('  --api-url    API server URL for post-registration');
      console.log('');
      console.log('Agent IDs: 1=Win32-x86, 2=Win32-x64, 5=Linux-x86, 6=Linux-x64, 25=Linux-ARM');
      process.exit(0);
    }
  }

  if (!args.meshid) {
    console.error('Error: --meshid is required');
    console.error('Usage: node install-agent.js --meshid <deviceGroupId> [--server https://localhost:443]');
    process.exit(1);
  }

  return args;
}

async function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith('https') ? https : http;
    const file = fs.createWriteStream(dest);
    proto.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        // Follow redirect
        file.close();
        fs.unlinkSync(dest);
        return downloadFile(res.headers.location, dest).then(resolve).catch(reject);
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
    }).on('error', (err) => {
      fs.unlinkSync(dest);
      reject(err);
    });
  });
}

function buildInstallBat(server, domain, meshid, agentid, apiUrl) {
  // Detect platform from agentid
  const isWindows = (agentid === 1 || agentid === 2 || agentid === 3 || agentid === 4);
  const isOsx = (agentid === 12 || agentid === 13);

  if (!isWindows) {
    return `@echo off
REM Pixel IT Connect — Agent Installer for non-Windows platforms
REM This script should be run as Administrator/root
echo Installing Pixel IT Connect Agent...
echo.
echo Server: ${server}
echo Device Group: ${meshid}
echo.
REM For Linux/macOS, use the meshinstall-linux.sh script instead
echo This platform requires manual installation.
echo Please contact your support provider.
pause`;
  }

  return `@echo off
REM ============================================================
REM Pixel IT Connect — Agent Installer (Permanent Install)
REM ============================================================
REM Run as Administrator
REM ============================================================

setlocal enabledelayedexpansion

REM --- Configuration ---
set "SERVER=${server}"
set "DOMAIN=${domain}"
set "MESHID=${meshid}"
set "AGENTID=${agentid}"
set "API_URL=${apiUrl}"

REM --- Paths ---
set "SCRIPT_DIR=%~dp0"
set "TEMP_DIR=%TEMP%\\pixelit-agent-install"

echo [PIXEL IT] Preparing installation...
echo.

REM --- Create temp directory ---
if exist "%TEMP_DIR%" rmdir /s /q "%TEMP_DIR%"
mkdir "%TEMP_DIR%"

REM --- Download agent binary ---
echo [1/3] Downloading agent binary...
cscript //nologo "%SYSTEMROOT%\\system32\\bitsadmin.vbs" /transfer pixelit-agent "%SERVER%/%DOMAIN%/agent.ashx?id=%AGENTID%&meshid=%MESHID%" "%TEMP_DIR%\\MeshAgent.exe" 2>nul
if exist "%TEMP_DIR%\\MeshAgent.exe" (
    echo     OK: Agent binary downloaded
) else (
    echo [FALLBACK] Trying PowerShell download...
    powershell -Command "Invoke-WebRequest -Uri '%SERVER%/%DOMAIN%/agent.ashx?id=%AGENTID%&meshid=%MESHID%' -OutFile '%TEMP_DIR%\\MeshAgent.exe' -UseBasicParsing"
    if not exist "%TEMP_DIR%\\MeshAgent.exe" (
        echo [ERROR] Failed to download agent binary
        echo Please check network connectivity and server address
        pause
        exit /b 1
    )
)

REM --- Download .msh config file ---
echo [2/3] Downloading device group configuration...
powershell -Command "Invoke-WebRequest -Uri '%SERVER%/%DOMAIN%/meshsettings?id=%MESHID%' -OutFile '%TEMP_DIR%\\meshagent.msh' -UseBasicParsing"
if not exist "%TEMP_DIR%\\meshagent.msh" (
    echo [ERROR] Failed to download configuration file
    pause
    exit /b 1
)
echo     OK: Configuration downloaded

REM --- Run permanent install ---
echo [3/3] Installing agent as permanent service...
"%TEMP_DIR%\\MeshAgent.exe" -fullinstall --copy-msh=1
if errorlevel 1 (
    echo [ERROR] Installation failed (error code: %errorlevel%)
    echo Try running as Administrator
    pause
    exit /b 1
)

echo.
echo [PIXEL IT] Agent installed successfully!
echo The agent will start automatically on system boot.
echo.
echo If this is the first time installing, please register this
echo computer in the Pixel IT Connect dashboard.
echo.

REM --- Cleanup ---
rmdir /s /q "%TEMP_DIR%"

pause`;
}

async function main() {
  const args = parseArgs();
  const tempDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pixelit-agent-'));

  try {
    console.log('Pixel IT Connect — Agent Package Generator');
    console.log('==========================================');
    console.log(`Server:     ${args.server}`);
    console.log(`Domain:     ${args.domain}`);
    console.log(`Device Grp: ${args.meshid}`);
    console.log(`Agent ID:   ${args.agentid}`);
    console.log(`Output:     ${args.output}`);
    console.log('');

    // Build download URLs
    const baseUrl = `${args.server}/${args.domain}`;
    const agentUrl = `${baseUrl}/agent.ashx?id=${args.agentid}&meshid=${args.meshid}`;
    const mshUrl = `${baseUrl}/meshsettings?id=${args.meshid}`;

    const agentPath = path.join(tempDir, 'MeshAgent.exe');
    const mshPath = path.join(tempDir, 'meshagent.msh');
    const installBatPath = path.join(tempDir, 'install.bat');

    // Download agent binary
    console.log('[1/3] Downloading agent binary...');
    await downloadFile(agentUrl, agentPath);
    console.log(`    OK: ${fs.statSync(agentPath).size} bytes`);

    // Download .msh file
    console.log('[2/3] Downloading device group configuration...');
    await downloadFile(mshUrl, mshPath);
    console.log(`    OK: ${fs.statSync(mshPath).size} bytes`);

    // Generate install script
    console.log('[3/3] Generating installation script...');
    const installBat = buildInstallBat(args.server, args.domain, args.meshid, args.agentid, args.apiUrl);
    fs.writeFileSync(installBatPath, installBat, 'utf8');
    console.log('    OK: install.bat generated');

    // Create zip using built-in Node.js archive (no external deps)
    console.log('');
    console.log('Creating ZIP archive...');
    const { execSync } = require('child_process');

    // Use PowerShell to create zip on Windows
    if (process.platform === 'win32') {
      const zipPath = path.resolve(args.output);
      const tempZip = path.join(tempDir, 'package.zip');

      // Create zip with PowerShell
      const psCmd = `
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $files = @(
          @{n='MeshAgent.exe';p='${agentPath.replace(/\\/g, '\\\\')}'},
          @{n='meshagent.msh';p='${mshPath.replace(/\\/g, '\\\\')}'},
          @{n='install.bat';p='${installBatPath.replace(/\\/g, '\\\\')}'}
        )
        $zip = [System.IO.Compression.ZipFile]::OpenWrite('${tempZip}')
        foreach ($f in $files) {
          $entry = $zip.CreateEntry($f.n)
          $bytes = [System.IO.File]::ReadAllBytes($f.p)
          $stream = $entry.Open()
          $stream.Write($bytes, 0, $bytes.Length)
          $stream.Close()
        }
        $zip.Dispose()
      `;

      execSync(`powershell -Command "${psCmd}"`, { stdio: 'pipe' });
      fs.copyFileSync(tempZip, zipPath);
      console.log(`Done: ${zipPath}`);
    } else {
      // Unix: use zip command or fallback
      try {
        execSync(`zip -j "${args.output}" "${agentPath}" "${mshPath}" "${installBatPath}"`, { stdio: 'pipe' });
        console.log(`Done: ${args.output}`);
      } catch (e) {
        console.error('zip command not found. Install zip utility or extract files manually:');
        console.error(`  - ${agentPath}`);
        console.error(`  - ${mshPath}`);
        console.error(`  - ${installBatPath}`);
        process.exit(1);
      }
    }

  } finally {
    // Cleanup temp dir
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
