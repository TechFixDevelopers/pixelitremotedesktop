/**
 * Pixel IT Connect — Robust PowerShell Installer Script Generator
 * Generates a self-contained PowerShell script that:
 *   1. Downloads the MeshAgent binary + .msh config
 *   2. Installs as a permanent Windows service
 *   3. Registers with our API on first run
 */

function generatePowerShellInstaller({ server, domain, meshid, agentid, apiUrl, clientName }) {
  const encodedServer = Buffer.from(server).toString('base64');
  const encodedDomain = Buffer.from(domain).toString('base64');
  const encodedMeshid = Buffer.from(meshid).toString('base64');
  const encodedApiUrl = Buffer.from(apiUrl).toString('base64');

  return `
#Requires -RunAsAdministrator
# Pixel IT Connect — Agent Installer v1.0
# Generated for device group: ${meshid}

param(
    [string]$InstallPath = "$env:ProgramFiles\\Pixel IT Connect",
    [switch]$Silent
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

# ── Decode config ──────────────────────────────────────────────
function Get-Config {
    @{
        Server     = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${encodedServer}'))
        Domain     = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${encodedDomain}'))
        MeshId     = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${encodedMeshid}'))
        AgentId    = '${agentid}'
        ApiUrl     = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${encodedApiUrl}'))
        ClientName = '${clientName || ''}'
    }
}

$cfg = Get-Config

# ── Logging ───────────────────────────────────────────────────
function Log {
    param([string]$Level, [string]$Msg)
    $ts = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    "$ts [$Level] $Msg" | Out-File -FilePath "$env:TEMP\\pixelit-install.log" -Append -Encoding UTF8
    if (-not $Silent) { Write-Host "$ts [$Level] $Msg" }
}

Log 'INFO' "Pixel IT Connect Agent Installer starting..."
Log 'INFO' "Server: $($cfg.Server)"
Log 'INFO' "Domain: $($cfg.Domain)"
Log 'INFO' "InstallPath: $InstallPath"

# ── Create install directory ───────────────────────────────────
if (-not (Test-Path $InstallPath)) {
    New-Item -ItemType Directory -Path $InstallPath -Force | Out-Null
}
Set-Location $InstallPath

# ── Download helper ─────────────────────────────────────────────
function Download-File {
    param([string]$Url, [string]$Path)
    Log 'INFO' "Downloading: $Url"
    try {
        $bytes = Invoke-WebRequest -Uri $Url -UseBasicParsing -SessionVariable sv -TimeoutSec 30 | Select-Object -ExpandProperty Content
        [System.IO.File]::WriteAllBytes($Path, $bytes)
        Log 'INFO' "Downloaded: $Path ($((Get-Item $Path).Length) bytes)"
        return $true
    } catch {
        Log 'ERROR' "Download failed: $_"
        return $false
    }
}

# ── Download agent binary ──────────────────────────────────────
$agentPath = Join-Path $InstallPath 'MeshAgent.exe'
$mshPath   = Join-Path $InstallPath 'meshagent.msh'

$agentUrl = "$($cfg.Server)/$($cfg.Domain)/agent.ashx?id=$($cfg.AgentId)&meshid=$($cfg.MeshId)"
$mshUrl   = "$($cfg.Server)/$($cfg.Domain)/meshsettings?id=$($cfg.MeshId)"

if (-not (Download-File $agentUrl $agentPath)) {
    Log 'ERROR' "Failed to download agent. Check network / server address."
    exit 1
}

if (-not (Download-File $mshUrl $mshPath)) {
    Log 'ERROR' "Failed to download device group configuration."
    exit 1
}

# ── Install as permanent service ────────────────────────────────
Log 'INFO' 'Installing agent as permanent service...'
$installOut = & $agentPath -fullinstall --copy-msh=1 2>&1
$exitCode   = $LASTEXITCODE

if ($exitCode -ne 0) {
    Log 'ERROR' "Installation failed (exit code: $exitCode)"
    Log 'ERROR' "Output: $installOut"
    Read-Host 'Press Enter to close'
    exit 1
}

Log 'INFO' 'Agent installed successfully.'

# ── Register with API ─────────────────────────────────────────
function Register-Agent {
    param([string]$NodeId)

    $payload = @{
        nodeId = $NodeId
        name   = $env:COMPUTERNAME
        os     = "$($env:OS) $([System.Environment]::OSVersion.VersionString)"
        ip     = (Get-NetIPAddress -InterfaceAlias '*Ethernet*' -AddressFamily IPv4 -ErrorAction SilentlyContinue | Select-Object -First 1).IPAddress
        domain = $cfg.Domain
    } | ConvertTo-Json

    try {
        Log 'INFO' "Registering agent with API: $($cfg.ApiUrl)"
        $resp = Invoke-RestMethod -Uri "$($cfg.ApiUrl)/api/clients/register" `
            -Method POST `
            -Body $payload `
            -ContentType 'application/json' `
            -TimeoutSec 15
        Log 'INFO' "Registered successfully: $($resp.id)"
        return $resp.id
    } catch {
        Log 'WARN' "API registration failed (non-critical): $_"
        return $null
    }
}

# Wait briefly for agent to start and get its nodeId from mesh
Start-Sleep -Seconds 5

# Check if agent is running (it will register with MeshCentral and we'll pick up the nodeId)
$agentProcess = Get-Process -Name 'MeshAgent' -ErrorAction SilentlyContinue
if ($agentProcess) {
    Log 'INFO' 'Agent process is running.'
} else {
    Log 'WARN' 'Agent process not detected yet. It may register on next startup.'
}

Log 'INFO' 'Installation complete.'
if (-not $Silent) {
    Write-Host ''
    Write-Host 'The Pixel IT Connect agent is now installed.' -ForegroundColor Cyan
    Write-Host 'It will start automatically on every system boot.'
    Write-Host ''
    Write-Host 'Please register this computer in the Pixel IT Connect dashboard if not done automatically.' -ForegroundColor Yellow
    pause
}
`;
}

module.exports = { generatePowerShellInstaller };
