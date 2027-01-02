[CmdletBinding()]
param(
    [string]$OutputDirectory = (Join-Path $PSScriptRoot "artifacts\portable")
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$repositoryRoot = [IO.Path]::GetFullPath($PSScriptRoot)
$git = Get-Command "git.exe" -ErrorAction SilentlyContinue
if (-not $git) { $git = Get-Command "git" -ErrorAction SilentlyContinue }
if (-not $git) { throw "Git is required to package tracked sources." }

& $git.Source -C $repositoryRoot rev-parse --is-inside-work-tree | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Directory is not a Git repository." }
$commit = (& $git.Source -C $repositoryRoot rev-parse --short=12 HEAD).Trim()
if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($commit)) {
    throw "Could not resolve HEAD commit."
}

$treeLines = & $git.Source -C $repositoryRoot ls-tree -r HEAD
if ($LASTEXITCODE -ne 0) { throw "Could not inspect Git tree." }
foreach ($line in $treeLines) {
    if ($line -match '^120000 blob ') {
        throw "Symlinks are not allowed in portable distributions."
    }
    $tab = $line.IndexOf([char]9)
    if ($tab -lt 0) { continue }
    $trackedPath = $line.Substring($tab + 1).Replace("\", "/")
    if ($trackedPath -match '(?i)(^|/)(local|node_modules|\.env(\.|$)|[^/]+\.progress\.json$)') {
        throw ("Blocked private or local path in Git tree: {0}" -f $trackedPath)
    }
}

$outputRoot = [IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Path $outputRoot -Force | Out-Null
$zipPath = Join-Path $outputRoot "PortfolioLab-portable-x64.zip"
$checksumPath = $zipPath + ".sha256"
$metadataPath = Join-Path $outputRoot "build-metadata.json"

$stage = Join-Path ([IO.Path]::GetTempPath()) ("portfoliolab-portable-" + [guid]::NewGuid().ToString("N"))
$sourceArchive = Join-Path $stage "source.zip"
$sourceRoot = Join-Path $stage "source"
$packageRoot = Join-Path $stage "PortfolioLab-portable-x64"
$stagedZip = Join-Path $stage "PortfolioLab-portable-x64.zip"

try {
    New-Item -ItemType Directory -Path $sourceRoot, $packageRoot -Force | Out-Null

    Write-Host ("Preparando fuentes rastreadas del commit {0}..." -f $commit) -ForegroundColor Cyan
    & $git.Source -C $repositoryRoot archive --format=zip "--prefix=PortfolioLab/" "--output=$sourceArchive" HEAD
    if ($LASTEXITCODE -ne 0) { throw "git archive failed." }
    Expand-Archive -LiteralPath $sourceArchive -DestinationPath $sourceRoot -Force
    $archiveRoot = Join-Path $sourceRoot "PortfolioLab"

    foreach ($entry in Get-ChildItem -LiteralPath $archiveRoot -Force) {
        Copy-Item -LiteralPath $entry.FullName -Destination $packageRoot -Recurse -Force
    }
    foreach ($exclude in @(
        ".github", ".gitignore", ".gitattributes", "tests", "crear_portable_windows.ps1", "artifacts",
        "AGENTS.md", "DESIGN.md", "PORTFOLIO_GUIDE.md", "PROJECT_PLAN.md", "ROADMAP.md", "TASKS.md"
    )) {
        $p = Join-Path $packageRoot $exclude
        if (Test-Path -LiteralPath $p) {
            Remove-Item -LiteralPath $p -Recurse -Force
        }
    }

    foreach ($forbidden in @("AGENTS.md", "DESIGN.md", "PORTFOLIO_GUIDE.md", "PROJECT_PLAN.md", "TASKS.md", ".github")) {
        if (Test-Path -LiteralPath (Join-Path $packageRoot $forbidden)) {
            throw ("Forbidden internal development artifact found in portable payload: {0}" -f $forbidden)
        }
    }

    foreach ($required in @(
        "index.html", "atlas.html", "app.js", "ecosystem-ui.js", "product-page.js", "atlas.js",
        "theme.js", "i18n.js", "styles.css", "atlas.css", "sitemap.xml", "robots.txt",
        "demo\catalog.js", "demo\ecosystem-health.js", "demo\ecosystem-health.json", "demo\sbom.cdx.json",
        "products\docops-qa.html", "products\decisionops.html", "products\inventoryops.html",
        "products\autopack.html", "products\visionline-edge-qa.html", "products\portfoliolab.html",
        "assets\portfoliolab-icon.svg", "assets\demo-walkthrough.webm", "ABRIR-PORTAFOLIO.cmd"
    )) {
        if (-not (Test-Path -LiteralPath (Join-Path $packageRoot $required))) {
            throw ("Missing required portable file: {0}" -f $required)
        }
    }

    $quickStart = @"
PORTFOLIOLAB PORTABLE - WINDOWS x64 (ESPAÑOL / ENGLISH)
=======================================================

[ESPAÑOL]
1. Extrae toda la carpeta PortfolioLab-portable-x64 desde este ZIP.
2. Abre index.html directamente en tu navegador (funciona 100% offline sin servidor) o ejecuta ABRIR-PORTAFOLIO.cmd para abrir el lanzador interactivo del portafolio.
3. Cambia idioma (Español / English) y tema (Sistema / Claro / Oscuro) desde los desplegables en la barra lateral.
4. Tu progreso de la academia se guarda localmente en el navegador y puede exportarse/importarse en JSON.
5. Verificación de integridad y SmartScreen: comprueba el archivo .sha256 de la release oficial en GitHub antes de ejecutar los scripts .cmd (Windows SmartScreen puede mostrar un aviso en scripts descargados sin certificado comercial).

[ENGLISH]
1. Extract the full PortfolioLab-portable-x64 folder from this ZIP.
2. Open index.html directly in your browser (works 100% offline with zero server dependencies) or run ABRIR-PORTAFOLIO.cmd for the interactive portfolio launcher.
3. Switch language (Español / English) and theme (System / Light / Dark) from the sidebar dropdowns.
4. Academy progress is stored locally in the browser and can be exported/imported as JSON.
5. Integrity & SmartScreen check: verify the official GitHub Release .sha256 file before running .cmd launcher scripts (Windows SmartScreen may prompt on unsigned downloaded scripts).
"@
    [IO.File]::WriteAllText((Join-Path $packageRoot "LEEME-PRIMERO.txt"), $quickStart, (New-Object System.Text.UTF8Encoding($true)))

    $maxRelativeLength = 0
    $longestRelative = ""
    $stagePrefixLength = $stage.Length + 1
    Get-ChildItem -LiteralPath $packageRoot -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring($stagePrefixLength)
        if ($rel.Length -gt $maxRelativeLength) {
            $maxRelativeLength = $rel.Length
            $longestRelative = $rel
        }
    }
    if ($maxRelativeLength -gt 155) {
        throw ("Internal path too long ({0} > 155): {1}" -f $maxRelativeLength, $longestRelative)
    }

    Compress-Archive -LiteralPath $packageRoot -DestinationPath $stagedZip -CompressionLevel Optimal
    $hash = (Get-FileHash -LiteralPath $stagedZip -Algorithm SHA256).Hash.ToLowerInvariant()
    $stagedChecksum = Join-Path $stage "PortfolioLab-portable-x64.zip.sha256"
    [IO.File]::WriteAllText($stagedChecksum,
        ("{0}  {1}{2}" -f $hash, [IO.Path]::GetFileName($zipPath), [Environment]::NewLine),
        [Text.Encoding]::ASCII)

    Move-Item -LiteralPath $stagedZip -Destination $zipPath -Force
    Move-Item -LiteralPath $stagedChecksum -Destination $checksumPath -Force

    $metadata = [ordered]@{
        product = "PortfolioLab"
        commit = $commit
        built_at_utc = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
        runtime = "Zero-dependency offline HTML/CSS/JS + PowerShell launcher"
        zip_file = [IO.Path]::GetFileName($zipPath)
        sha256 = $hash
        size_bytes = (Get-Item -LiteralPath $zipPath).Length
        max_relative_path_length = $maxRelativeLength
    }
    [IO.File]::WriteAllText($metadataPath, ($metadata | ConvertTo-Json -Depth 4) + [Environment]::NewLine, (New-Object System.Text.UTF8Encoding($false)))

    Write-Host ("Portable: {0}" -f $zipPath) -ForegroundColor Green
    Write-Host ("Commit: {0} | Max path: {1} | SHA-256: {2}" -f $commit, $maxRelativeLength, $hash)
}
finally {
    if (Test-Path -LiteralPath $stage) {
        Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
    }
}
