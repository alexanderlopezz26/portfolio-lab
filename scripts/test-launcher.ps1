$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$launcherPath = Join-Path $root 'scripts/portfolio.ps1'
$source = Get-Content -LiteralPath $launcherPath -Raw
$tokens = $null
$errors = $null
[void][System.Management.Automation.Language.Parser]::ParseFile($launcherPath,[ref]$tokens,[ref]$errors)
if ($errors.Count) { throw 'El launcher contiene errores de sintaxis PowerShell.' }
$start = $source.IndexOf('function Get-AutoPython')
$end = $source.IndexOf('function Start-DocOps')
if ($start -lt 0 -or $end -le $start) { throw 'No se encontró el bloque de inicio de AutoPack.' }
$autoPack = $source.Substring($start,$end - $start)
if (-not $autoPack.Contains('.venv-core\Scripts\python.exe')) { throw 'El launcher debe usar el intérprete local .venv-core.' }
if (-not $autoPack.Contains('import cv2, numpy')) { throw 'El launcher debe verificar OpenCV y NumPy.' }
if (-not $autoPack.Contains('Get-AutoPython $root')) { throw 'Start-AutoPack debe validar el entorno del propio repositorio.' }
if (-not $autoPack.Contains("Start-WebProcess 'AutoPack Diagnostics'")) { throw 'La HMI debe arrancar directamente con el Python del entorno.' }
if ($autoPack.Contains('py.exe') -or $autoPack.Contains('python.exe -S') -or $autoPack.Contains('prefix =')) { throw 'El inicio de AutoPack no debe recurrir a Python global ni desactivar site-packages.' }
Write-Host 'Launcher AutoPack: entorno .venv-core y dependencias de visión verificados.'