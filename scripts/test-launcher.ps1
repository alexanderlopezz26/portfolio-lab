$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$launcherPath = Join-Path $root 'scripts/portfolio.ps1'
$source = Get-Content -LiteralPath $launcherPath -Raw
$tokens = $null
$errors = $null
[void][System.Management.Automation.Language.Parser]::ParseFile($launcherPath,[ref]$tokens,[ref]$errors)
if ($errors.Count) { throw 'El launcher contiene errores de sintaxis PowerShell.' }

$autoPackStart = $source.IndexOf('function Get-AutoPython')
$docOpsStart = $source.IndexOf('function Start-DocOps')
if ($autoPackStart -lt 0 -or $docOpsStart -le $autoPackStart) { throw 'No se encontró el bloque de inicio de AutoPack.' }
$autoPack = $source.Substring($autoPackStart,$docOpsStart - $autoPackStart)
if (-not $autoPack.Contains('.venv-core\Scripts\python.exe')) { throw 'El launcher debe usar el intérprete local .venv-core.' }
if (-not $autoPack.Contains('import cv2, numpy')) { throw 'El launcher debe verificar OpenCV y NumPy.' }
if (-not $autoPack.Contains('Get-AutoPython $root')) { throw 'Start-AutoPack debe validar el entorno del propio repositorio.' }
if (-not $autoPack.Contains("Start-WebProcess 'AutoPack Diagnostics'")) { throw 'La HMI debe arrancar directamente con el Python del entorno.' }
if ($autoPack.Contains('py.exe') -or $autoPack.Contains('python.exe -S') -or $autoPack.Contains('prefix =')) { throw 'El inicio de AutoPack no debe recurrir a Python global ni desactivar site-packages.' }

foreach ($id in @('inventoryops','autopack','docops','visionline','decisionops')) {
    if (-not $source.Contains("'$id' {")) { throw "Falta el dispatch de $id." }
    if (-not $source.Contains("Start-ProjectWindow $id")) { throw "Falta la opción de menú de $id." }
}

if (-not $source.Contains('function Ensure-DecisionOpsPostgres')) { throw 'Falta el preflight de PostgreSQL para DecisionOps.' }
if (-not $source.Contains('postgresql-x64-18')) { throw 'El preflight debe reconocer el servicio local PostgreSQL 18.' }
if (-not $source.Contains("[version]'18.7'")) { throw 'El launcher no debe rebajar el mínimo PostgreSQL de DecisionOps.' }
if (-not $source.Contains('function Get-CommandText')) { throw 'Falta la consulta segura de runtimes del diagnóstico.' }

$pwsh = Join-Path $PSHOME 'pwsh.exe'
$output = & $pwsh -NoLogo -NoProfile -File $launcherPath -CheckOnly 2>&1
if ($LASTEXITCODE -ne 0) {
    $output | ForEach-Object { Write-Host "$_" }
    throw 'El selector -CheckOnly falló en el entorno actual.'
}
Write-Host 'Launcher: todos los destinos tienen dispatch y -CheckOnly terminó sin excepción.'
