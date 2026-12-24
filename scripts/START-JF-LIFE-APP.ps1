# One double-click: open the JF LIFE bots PWA in your default browser.
# For a full library link + manifest, use RUN-JF-LIFE-LOCAL.ps1 -BuildLibrary -OpenBotsApp

param(
    [switch]$BuildLibrary,
    [switch]$PublishLibrary
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Resolve-Path (Join-Path $scriptDir "..")
Set-Location $repoRoot

$appUrl = Join-Path $repoRoot "App\JF-LIFE.html"
if (-not (Test-Path -LiteralPath $appUrl)) {
    throw "JF LIFE app not found at $appUrl"
}

if ($BuildLibrary -or $PublishLibrary) {
    $localScript = Join-Path $scriptDir "RUN-JF-LIFE-LOCAL.ps1"
    if (-not (Test-Path -LiteralPath $localScript)) {
        throw "RUN-JF-LIFE-LOCAL.ps1 is missing."
    }
    $args = @()
    if ($BuildLibrary) { $args += "-BuildLibrary" }
    if ($PublishLibrary) { $args += "-PublishLibrary" }
    $args += "-NoDashboard"
    & $localScript @args
}

Write-Host "Opening JF LIFE (local bots, auto-setup on load)..."
Start-Process $appUrl