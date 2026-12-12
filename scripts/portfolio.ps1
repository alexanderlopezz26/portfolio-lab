[CmdletBinding()]
param(
    [ValidateSet('autopack','inventoryops','docops','visionline','decisionops')]
    [string]$RunProject,
    [switch]$StartAll,
    [switch]$CheckOnly
)

$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) {
    Write-Host 'Se requiere PowerShell 7.' -ForegroundColor Red
    exit 1
}

$script:PortfolioRoot = Split-Path -Parent $PSScriptRoot
$script:Parent = Split-Path -Parent $script:PortfolioRoot
$script:Cfg = @{
    Roots = @{}
    Ports = @{
        inventoryops = 4310
        autopack = 8876
        decisionops = 8001
        docops = 8002
        visionline = 8003
    }
    Db = @{
        PostgresBin = 'C:\Program Files\PostgreSQL\18\bin'
        decisionOpsPort = 5432
        docOpsPort = 56438
        visionLinePort = 56387
    }
    RuntimePaths = @{
        Node = ''
    }
}

$cfgPath = Join-Path $script:PortfolioRoot 'local/launcher-settings.json'
if (Test-Path -LiteralPath $cfgPath) {
    $custom = Get-Content -LiteralPath $cfgPath -Raw | ConvertFrom-Json

    if ($custom.projectRoots) {
        foreach ($p in $custom.projectRoots.PSObject.Properties) {
            $script:Cfg.Roots[$p.Name] = [string]$p.Value
        }
    }

    if ($custom.ports) {
        foreach ($p in $custom.ports.PSObject.Properties) {
            $n = [int]$p.Value
            if ($n -lt 1024 -or $n -gt 65535) {
                throw 'Puerto inválido en launcher-settings.json'
            }
            $script:Cfg.Ports[$p.Name] = $n
        }
    }

    if ($custom.database) {
        foreach ($p in $custom.database.PSObject.Properties) {
            $script:Cfg.Db[$p.Name] = $p.Value
        }
    }

    if ($custom.runtimePaths) {
        foreach ($p in $custom.runtimePaths.PSObject.Properties) {
            $script:Cfg.RuntimePaths[$p.Name] = [string]$p.Value
        }
    }
}

$script:Aliases = @{
    autopack = @('AutoPack v1','AutoPack','autopack')
    decisionops = @('Decisionops','DecisionOps','decisionops')
    docops = @('Docops-qa','DocOps-QA','docops-qa')
    inventoryops = @('InventoryOps','inventoryops')
    visionline = @('Visionline-edge-qa','Visionline-edge','VisionLine-edge-qa')
    'develop-anything' = @('DevelopAnithing','DevelopAnything','develop-anything')
}

$script:Markers = @{
    autopack = 'servidor_hmi.py'
    decisionops = 'config/settings.py'
    docops = 'documents/management/commands/create_operator.py'
    inventoryops = 'app.mjs'
    visionline = 'visionline/settings.py'
    'develop-anything' = 'skills/develop-anything/SKILL.md'
}

function Get-Root([string]$id) {
    if ($id -eq 'portfolio-lab') {
        return $script:PortfolioRoot
    }

    $marker = $script:Markers[$id]
    if (-not $marker) {
        return $null
    }

    if ($script:Cfg.Roots.ContainsKey($id)) {
        $value = [string]$script:Cfg.Roots[$id]
        if ([IO.Path]::IsPathRooted($value)) {
            $path = $value
        }
        else {
            $path = Join-Path $script:Parent $value
        }

        if (Test-Path -LiteralPath (Join-Path $path $marker) -PathType Leaf) {
            return (Resolve-Path -LiteralPath $path).Path
        }
        return $null
    }

    foreach ($folder in $script:Aliases[$id]) {
        $path = Join-Path $script:Parent $folder
        if (Test-Path -LiteralPath (Join-Path $path $marker) -PathType Leaf) {
            return (Resolve-Path -LiteralPath $path).Path
        }
    }

    return $null
}

function Test-Port([int]$port) {
    $client = [Net.Sockets.TcpClient]::new()
    try {
        $async = $client.BeginConnect('127.0.0.1', $port, $null, $null)
        if (-not $async.AsyncWaitHandle.WaitOne(250)) {
            return $false
        }
        $client.EndConnect($async)
        return $client.Connected
    }
    catch {
        return $false
    }
    finally {
        $client.Dispose()
    }
}

function Wait-Port([int]$port) {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    while ($timer.Elapsed.TotalSeconds -lt 30) {
        if (Test-Port $port) {
            return $true
        }
        Start-Sleep -Milliseconds 300
    }
    return $false
}

function Get-ExecutableText([string]$executable, [string[]]$Arguments) {
    if ([string]::IsNullOrWhiteSpace($executable) -or -not (Test-Path -LiteralPath $executable -PathType Leaf)) {
        return $null
    }
    try {
        $output = & $executable @Arguments 2>&1
        $exitCode = $LASTEXITCODE
    }
    catch {
        return $null
    }
    if ($exitCode -ne 0) { return $null }
    return (($output | ForEach-Object { "$_" }) -join ' ').Trim()
}

function Get-CommandText([string]$name, [string[]]$Arguments) {
    $command = Get-Command $name -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $command) { return $null }
    $executable = if ($command.Source) { $command.Source } else { $command.Name }
    return Get-ExecutableText $executable $Arguments
}

function Get-PostgresToolsVersion {
    $postgres = Join-Path ([string]$script:Cfg.Db.PostgresBin) 'postgres.exe'
    $output = Get-ExecutableText $postgres @('--version')
    if ($output -notmatch '(?i)PostgreSQL\)?\s+(\d+)\.(\d+)') { return $null }
    return [version]("$($Matches[1]).$($Matches[2])")
}

function Ensure-DecisionOpsPostgres {
    $version = Get-PostgresToolsVersion
    if ($null -eq $version) {
        throw "No se encontró postgres.exe funcional en $($script:Cfg.Db.PostgresBin). Configura herramientas PostgreSQL 18."
    }
    if ($version.Major -ne 18 -or $version -lt [version]'18.7') {
        throw "DecisionOps requiere PostgreSQL 18.7 o posterior de la serie 18. Se detectó $version. Actualiza el parche con respaldo y procedimiento oficial; PortfolioLab no actualizará ni modificará el clúster."
    }

    $port = [int]$script:Cfg.Db.decisionOpsPort
    if (-not (Test-Port $port)) {
        $serviceName = 'postgresql-x64-18'
        $service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
        if (-not $service) {
            throw "No responde PostgreSQL en 127.0.0.1:$port y no existe el servicio Windows $serviceName. Inicia una instancia local PostgreSQL 18.7+."
        }
        if ($service.Status -ne 'Running') {
            try {
                Start-Service -Name $serviceName -ErrorAction Stop
            }
            catch {
                throw "No se pudo iniciar $serviceName. Verifica permisos de Windows. No se modificaron bases ni credenciales. Detalle: $($_.Exception.Message)"
            }
        }
        if (-not (Wait-Port $port)) {
            throw "El servicio $serviceName no abrió 127.0.0.1:$port. Revisa su log y el puerto configurado."
        }
    }
    return "PostgreSQL $version; puerto local $port disponible."
}

function Confirm-Local([string]$message) {
    return ((Read-Host "$message (s/N)") -match '^(s|si|sí|y|yes)$')
}

function Invoke-Python([string]$root, [string]$python, [string[]]$Arguments) {
    Push-Location $root
    try {
        & $python @Arguments
        if ($LASTEXITCODE -ne 0) {
            throw "Falló: $($Arguments -join ' ')"
        }
    }
    finally {
        Pop-Location
    }
}

function Get-UserCount([string]$root, [string]$python, [string]$expression) {
    Push-Location $root
    try {
        $output = & $python manage.py shell -c $expression
        if ($LASTEXITCODE -ne 0) {
            throw 'No se pudo consultar las cuentas locales.'
        }

        $count = $output |
            ForEach-Object {
                if ("$_" -match '^\s*(\d+)\s*$') {
                    [int]$Matches[1]
                }
            } |
            Select-Object -Last 1

        if ($null -eq $count) {
            throw 'Django no devolvió el conteo de cuentas.'
        }
        return [int]$count
    }
    finally {
        Pop-Location
    }
}

function Start-WebProcess(
    [string]$name,
    [string]$root,
    [string]$exe,
    [string[]]$Arguments,
    [int]$port,
    [string]$url
) {
    if (Test-Port $port) {
        throw "El puerto $port ya está ocupado. Cierra ese servicio o cambia el puerto en local/launcher-settings.json."
    }

    Write-Host "Iniciando $name en $url" -ForegroundColor Cyan
    $process = Start-Process -FilePath $exe -ArgumentList $Arguments -WorkingDirectory $root -NoNewWindow -PassThru

    try {
        if (Wait-Port $port) {
            try {
                Start-Process -FilePath $url
            }
            catch {
                Write-Warning "Abre manualmente $url"
            }
        }
        else {
            $process.Refresh()
            if ($process.HasExited) {
                throw "$name terminó antes de abrir el puerto (código $($process.ExitCode))."
            }
            Write-Warning "El puerto $port no respondió en 30 s; revisa esta terminal."
        }

        Wait-Process -Id $process.Id
        $process.Refresh()
        if ($process.ExitCode -ne 0) {
            Write-Warning "$name terminó con código $($process.ExitCode)."
        }
    }
    finally {
        try {
            $process.Refresh()
            if (-not $process.HasExited) {
                Stop-Process -Id $process.Id -Force
            }
        }
        catch {}
    }
}

function Start-InventoryOps {
    $root = Get-Root inventoryops
    if (-not $root) {
        throw 'No se encontró InventoryOps junto a PortfolioLab.'
    }

    $configuredNode = [string]$script:Cfg.RuntimePaths.Node
    if (-not [string]::IsNullOrWhiteSpace($configuredNode)) {
        if ([IO.Path]::IsPathRooted($configuredNode)) {
            $nodePath = $configuredNode
        }
        else {
            $nodePath = Join-Path $script:PortfolioRoot $configuredNode
        }

        if (-not (Test-Path -LiteralPath $nodePath -PathType Leaf)) {
            throw "No se encontró el Node configurado en runtimePaths.node: $nodePath"
        }
        $nodeExe = (Resolve-Path -LiteralPath $nodePath).Path
    }
    else {
        $node = Get-Command node.exe -ErrorAction SilentlyContinue
        if (-not $node) {
            throw 'Falta Node.js 24.22.3 o posterior de la rama 24.'
        }
        $nodeExe = $node.Source
    }

    $versionText = (& $nodeExe --version).Trim()
    if (
        $LASTEXITCODE -ne 0 -or
        $versionText -notmatch '^v24\.\d+\.\d+$' -or
        [version]($versionText.TrimStart('v')) -lt [version]'24.22.3'
    ) {
        throw "InventoryOps requiere Node.js 24.22.3+ en 24.x; detectado $versionText."
    }

    $port = [int]$script:Cfg.Ports.inventoryops
    $env:INVENTORY_PORT = [string]$port
    Start-WebProcess 'InventoryOps' $root $nodeExe @('--disable-warning=ExperimentalWarning','app.mjs') $port "http://127.0.0.1:$port"
}

function Get-AutoPython([string]$root) {
    $python = Join-Path $root '.venv-core\Scripts\python.exe'
    if (-not (Test-Path -LiteralPath $python -PathType Leaf)) {
        throw "AutoPack no tiene .venv-core. Crea el entorno y sus dependencias siguiendo el README de AutoPack. El lanzador no instala paquetes."
    }

    $versionText = (& $python -c "import sys; print('{}.{}.{}'.format(sys.version_info.major, sys.version_info.minor, sys.version_info.micro))").Trim()
    if ($LASTEXITCODE -ne 0) { throw "No se pudo consultar la versión de Python de .venv-core." }
    try { $runtimeVersion = [version]$versionText } catch { throw "Versión de Python no válida en .venv-core: $versionText" }
    if ($runtimeVersion -lt [version]'3.12' -or $runtimeVersion -ge [version]'3.16') {
        throw "AutoPack Diagnostics requiere .venv-core con Python 3.12 a 3.15; detectado $versionText."
    }

    $visionProbe = & $python -c "import cv2, numpy; print('OpenCV ' + cv2.__version__)" 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "El entorno .venv-core no tiene OpenCV y NumPy disponibles. Revisa la instalación de requirements-core.txt en AutoPack. Detalle: $visionProbe"
    }

    return (Resolve-Path -LiteralPath $python).Path
}

function Start-AutoPack {
    $root = Get-Root autopack
    if (-not $root) {
        throw 'No se encontró AutoPack v1 junto a PortfolioLab.'
    }

    $python = Get-AutoPython $root
    $port = [int]$script:Cfg.Ports.autopack
    $arguments = @('servidor_hmi.py','--puerto',[string]$port,'--vista','diagnostics','--registros','.autopack-local/portfolio-launcher')

    Start-WebProcess 'AutoPack Diagnostics' $root $python $arguments $port "http://127.0.0.1:$port/?vista=diagnostics"
}

function Start-DocOps {
    $root = Get-Root docops
    if (-not $root) {
        throw 'No se encontró DocOps QA junto a PortfolioLab.'
    }

    $python = Join-Path $root '.venv/Scripts/python.exe'
    if (-not (Test-Path $python -PathType Leaf)) {
        throw 'DocOps no tiene .venv. Sigue su README; el lanzador no instala dependencias.'
    }

    $pgbin = [string]$script:Cfg.Db.PostgresBin
    $dbScript = Join-Path $root 'scripts/start_local_db.ps1'
    if (-not (Test-Path (Join-Path $pgbin 'pg_ctl.exe')) -or -not (Test-Path $dbScript)) {
        throw "No se encontraron PostgreSQL 18 y el script local. Ruta esperada: $pgbin"
    }

    $cluster = Join-Path $root '.runtime/postgres'
    $newCluster = -not (Test-Path (Join-Path $cluster 'PG_VERSION'))
    if ($newCluster -and -not (Confirm-Local 'DocOps inicializará su propio PostgreSQL local y generará credenciales privadas. ¿Continuar?')) {
        throw 'Se canceló la inicialización de DocOps.'
    }

    & $dbScript -PostgresBin $pgbin -Port ([int]$script:Cfg.Db.docOpsPort)
    if (-not $?) {
        throw 'No se pudo iniciar PostgreSQL de DocOps.'
    }

    $localEnv = Join-Path $root '.runtime/local-env.ps1'
    if (-not (Test-Path $localEnv)) {
        throw 'No se creó el entorno local de DocOps.'
    }

    $allowedEnv = @(
        'DOCOPS_DB_PORT',
        'DOCOPS_DB_NAME',
        'DOCOPS_DB_USER',
        'DOCOPS_DB_PASSWORD',
        'DOCOPS_SECRET_KEY',
        'DOCOPS_DEBUG'
    )
    $assignmentPattern = '^\$env:([A-Z0-9_]+)\s*=\s*''([^'']*)''\s*$'

    foreach ($line in Get-Content -LiteralPath $localEnv) {
        if ([string]::IsNullOrWhiteSpace($line)) {
            continue
        }

        if ($line -notmatch $assignmentPattern) {
            throw 'El archivo de entorno local de DocOps no tiene el formato esperado; no se ejecutó.'
        }

        $key = $Matches[1]
        $value = $Matches[2]
        if ($key -notin $allowedEnv) {
            throw "Variable no permitida en el entorno local de DocOps: $key"
        }

        Set-Item -Path ("Env:" + $key) -Value $value
    }

    $tesseract = Join-Path $root '.runtime/msys64/ucrt64/bin/tesseract.exe'
    if (Test-Path $tesseract) {
        $env:DOCOPS_TESSERACT = $tesseract
    }
    elseif (-not $env:DOCOPS_TESSERACT) {
        $command = Get-Command tesseract.exe -ErrorAction SilentlyContinue
        if ($command) {
            $env:DOCOPS_TESSERACT = $command.Source
        }
        else {
            Write-Warning 'Tesseract no está disponible; el OCR de escaneos no funcionará hasta configurarlo.'
        }
    }

    Invoke-Python $root $python @('manage.py','migrate','--noinput')
    $users = Get-UserCount $root $python "from django.contrib.auth import get_user_model; print(get_user_model().objects.count())"

    $env:DOCOPS_DEBUG = '1'
    $port = [int]$script:Cfg.Ports.docops
    $url = "http://127.0.0.1:$port"
    if ($users -eq 0) {
        Write-Host 'No hay cuentas locales. Crea tu cuenta de operador desde el navegador.' -ForegroundColor Cyan
        $url += '/register/'
    }

    Start-WebProcess 'DocOps QA' $root $python @('manage.py','runserver','--noreload',"127.0.0.1:$port") $port $url
}

function Start-VisionLine {
    $root = Get-Root visionline
    if (-not $root) {
        throw 'No se encontró VisionLine junto a PortfolioLab.'
    }

    $python = Join-Path $root '.venv/Scripts/python.exe'
    if (-not (Test-Path $python -PathType Leaf)) {
        throw 'VisionLine no tiene .venv. Sigue su README; el lanzador no instala dependencias.'
    }

    $pgbin = [string]$script:Cfg.Db.PostgresBin
    $pgctl = Join-Path $pgbin 'pg_ctl.exe'
    $dbScript = Join-Path $root 'scripts/local-db.ps1'
    if (-not (Test-Path $pgctl) -or -not (Test-Path $dbScript)) {
        throw "No se encontraron PostgreSQL 18 y el script local. Ruta esperada: $pgbin"
    }

    $cluster = Join-Path $root '.pgdata'
    $dotenv = Join-Path $root '.env'
    $hasCluster = Test-Path (Join-Path $cluster 'PG_VERSION')
    $hasEnv = Test-Path $dotenv

    if (-not $hasCluster -and -not $hasEnv) {
        if (-not (Confirm-Local 'VisionLine inicializará su PostgreSQL local y generará credenciales privadas. ¿Continuar?')) {
            throw 'Se canceló la inicialización de VisionLine.'
        }
        & $dbScript -Action Initialize -Bin $pgbin -Port ([int]$script:Cfg.Db.visionLinePort)
        if (-not $?) {
            throw 'Falló la inicialización de VisionLine.'
        }
    }
    elseif ($hasCluster -and $hasEnv) {
        & $pgctl status -D $cluster *> $null
        if ($LASTEXITCODE -ne 0) {
            & $dbScript -Action Start -Bin $pgbin -Port ([int]$script:Cfg.Db.visionLinePort)
            if (-not $?) {
                throw 'Falló el arranque de PostgreSQL de VisionLine.'
            }
        }
        else {
            Write-Host 'PostgreSQL de VisionLine ya está activo.'
        }
    }
    else {
        throw 'La configuración de VisionLine está incompleta (.pgdata y .env deben existir juntos). No se modificó.'
    }

    Invoke-Python $root $python @('manage.py','migrate','--noinput')

    $demo = Join-Path $root 'data/demo'
    $model = Join-Path $root 'artifacts/demo.json'
    if (-not (Test-Path $model)) {
        if (Test-Path $demo) {
            throw 'Existe data/demo pero falta artifacts/demo.json. No sobrescribiré datos; revisa el README y termina el freeze manualmente.'
        }

        Invoke-Python $root $python @('-m','visionline.dataset','demo','data/demo')
        New-Item -ItemType Directory -Force -Path (Join-Path $root 'artifacts') | Out-Null
        Invoke-Python $root $python @('-m','visionline.dataset','freeze','data/demo','artifacts/demo.json','--kind','synthetic')
    }

    $port = [int]$script:Cfg.Ports.visionline
    Start-WebProcess 'VisionLine' $root $python @('manage.py','runserver','--insecure','--noreload',"127.0.0.1:$port") $port "http://127.0.0.1:$port"
}

function Start-DecisionOps {
    $root = Get-Root decisionops
    if (-not $root) {
        throw 'No se encontró DecisionOps junto a PortfolioLab.'
    }

    $python = Join-Path $root '.venv/Scripts/python.exe'
    if (-not (Test-Path $python -PathType Leaf)) {
        throw 'DecisionOps no tiene .venv. Sigue su README; el lanzador no instala dependencias.'
    }

    $postgresStatus = Ensure-DecisionOpsPostgres
    Write-Host $postgresStatus -ForegroundColor Green

    $hadPassword = -not [string]::IsNullOrEmpty($env:PGPASSWORD)
    $hadKey = -not [string]::IsNullOrEmpty($env:DJANGO_SECRET_KEY)

    try {
        $env:PGHOST = '127.0.0.1'
        $env:PGPORT = [string]$script:Cfg.Db.decisionOpsPort
        $env:PGDATABASE = 'decisionops'
        $env:PGUSER = 'decisionops'

        if (-not $hadPassword) {
            $secure = Read-Host 'Contraseña del rol local PostgreSQL decisionops (entrada oculta)' -AsSecureString
            if ($secure.Length -eq 0) {
                throw 'Se requiere la contraseña local de PostgreSQL.'
            }

            $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
            try {
                $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
            }
            finally {
                [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
                $secure.Dispose()
            }
        }

        if (-not $hadKey) {
            $bytes = New-Object byte[] 48
            $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
            try {
                $rng.GetBytes($bytes)
            }
            finally {
                $rng.Dispose()
            }

            $env:DJANGO_SECRET_KEY = [Convert]::ToBase64String($bytes)
            Write-Host 'Se generó una clave Django temporal para este proceso.'
        }

        $env:DJANGO_DEBUG = '1'
        Write-Host 'DecisionOps exige PostgreSQL 18.7 o posterior en la serie 18.'
        Invoke-Python $root $python @('manage.py','check_local_database')
        Invoke-Python $root $python @('manage.py','migrate','--noinput')

        $admins = Get-UserCount $root $python "from django.contrib.auth import get_user_model; print(get_user_model().objects.filter(is_superuser=True).count())"
        if ($admins -eq 0) {
            if (Confirm-Local 'No existe superusuario. ¿Ejecutar createsuperuser?') {
                Invoke-Python $root $python @('manage.py','createsuperuser')
            }
            else {
                Write-Warning 'Crea después un administrador con manage.py createsuperuser.'
            }
        }

        $port = [int]$script:Cfg.Ports.decisionops
        Start-WebProcess 'DecisionOps' $root $python @('manage.py','runserver','--noreload',"127.0.0.1:$port") $port "http://127.0.0.1:$port"
    }
    finally {
        if (-not $hadPassword) {
            Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
        }
        if (-not $hadKey) {
            Remove-Item Env:DJANGO_SECRET_KEY -ErrorAction SilentlyContinue
        }
    }
}

function Invoke-Project([string]$id) {
    switch ($id) {
        'inventoryops' { Start-InventoryOps }
        'autopack' { Start-AutoPack }
        'docops' { Start-DocOps }
        'visionline' { Start-VisionLine }
        'decisionops' { Start-DecisionOps }
        default { throw "Proyecto desconocido: $id" }
    }
}

function Start-ProjectWindow([string]$id) {
    if (-not (Get-Root $id)) {
        Write-Warning "$id no se encontró. Revisa nombres de carpetas o local/launcher-settings.json."
        return
    }

    $shell = Join-Path $PSHOME 'pwsh.exe'
    $file = (Resolve-Path -LiteralPath $PSCommandPath).Path
    $arguments = '-NoProfile -ExecutionPolicy Bypass -NoExit -File "' + $file + '" -RunProject ' + $id
    Start-Process -FilePath $shell -ArgumentList $arguments -WorkingDirectory $script:PortfolioRoot
}

function Open-PortfolioLab {
    $local = Join-Path $script:PortfolioRoot 'local/index.html'
    $demo = Join-Path $script:PortfolioRoot 'index.html'
    if (Test-Path $local) {
        $target = $local
    }
    else {
        $target = $demo
    }

    if (-not (Test-Path $target)) {
        throw 'No se encontró index.html de PortfolioLab.'
    }
    Start-Process -FilePath $target
}

function Open-DevelopAnything {
    $root = Get-Root 'develop-anything'
    if (-not $root) {
        throw 'No se encontró DevelopAnything.'
    }
    Start-Process -FilePath 'explorer.exe' -ArgumentList $root
    Write-Host 'DevelopAnything es una skill de Codex, no un servidor de aplicación.'
}

function Show-Status {
    Write-Host 'PortfolioLab Launcher — diagnóstico local' -ForegroundColor Cyan
    foreach ($id in @('portfolio-lab','inventoryops','autopack','docops','visionline','decisionops','develop-anything')) {
        $path = Get-Root $id
        if ($path) { Write-Host "[ENCONTRADO] $id  $path" -ForegroundColor Green }
        else { Write-Host "[FALTA] $id" -ForegroundColor Yellow }
    }

    Write-Host ([Environment]::NewLine + 'Runtimes y servicios:') -ForegroundColor Cyan
    $nodeVersion = Get-CommandText 'node.exe' @('--version')
    if ($nodeVersion -match '^v24\.\d+\.\d+$' -and [version]($nodeVersion.TrimStart('v')) -ge [version]'24.22.3') {
        Write-Host "Node: $nodeVersion (compatible con InventoryOps)" -ForegroundColor Green
    }
    elseif ($nodeVersion) {
        Write-Host "Node: $nodeVersion (InventoryOps requiere 24.22.3+ en 24.x; usa runtimePaths.node si corresponde)." -ForegroundColor Yellow
    }
    else {
        Write-Host 'Node: no se encontró un ejecutable funcional.' -ForegroundColor Yellow
    }

    $pythonVersion = Get-CommandText 'py.exe' @('-3.15','--version')
    if ($pythonVersion -match '^Python 3\.15(?:\.\d+)?$') {
        Write-Host "Python Launcher: $pythonVersion"
    }
    elseif (Get-Command 'py.exe' -ErrorAction SilentlyContinue) {
        Write-Host 'Python Launcher: py.exe existe pero no respondió como lanzador utilizable; se ignora. Los proyectos usan sus entornos virtuales.' -ForegroundColor Yellow
    }
    else {
        Write-Host 'Python Launcher: no encontrado; los proyectos usan sus entornos virtuales.' -ForegroundColor DarkGray
    }

    $postgresVersion = Get-PostgresToolsVersion
    if ($null -ne $postgresVersion) {
        $color = if ($postgresVersion.Major -eq 18 -and $postgresVersion -ge [version]'18.7') { 'Green' } else { 'Yellow' }
        Write-Host "PostgreSQL tools: $postgresVersion" -ForegroundColor $color
    }
    else {
        Write-Host 'PostgreSQL tools: no se encontró postgres.exe funcional.' -ForegroundColor Yellow
    }

    $decisionRoot = Get-Root decisionops
    if ($decisionRoot) {
        if (Test-Path (Join-Path $decisionRoot '.venv/Scripts/python.exe') -PathType Leaf) {
            Write-Host 'DecisionOps Python: .venv disponible.' -ForegroundColor Green
        }
        else { Write-Host 'DecisionOps Python: falta .venv/Scripts/python.exe.' -ForegroundColor Yellow }

        if ($null -eq $postgresVersion -or $postgresVersion.Major -ne 18 -or $postgresVersion -lt [version]'18.7') {
            Write-Host 'DecisionOps PostgreSQL: bloqueado; requiere herramientas 18.7+ de la serie 18.' -ForegroundColor Yellow
        }
        elseif (Test-Port ([int]$script:Cfg.Db.decisionOpsPort)) {
            Write-Host "DecisionOps PostgreSQL: 127.0.0.1:$($script:Cfg.Db.decisionOpsPort) responde; el proyecto validará la versión real del servidor." -ForegroundColor Green
        }
        else {
            $service = Get-Service -Name 'postgresql-x64-18' -ErrorAction SilentlyContinue
            if ($service) {
                Write-Host "DecisionOps PostgreSQL: puerto sin respuesta; servicio $($service.Name) está $($service.Status)." -ForegroundColor Yellow
            }
            else { Write-Host 'DecisionOps PostgreSQL: puerto sin respuesta y servicio postgresql-x64-18 no registrado.' -ForegroundColor Yellow }
        }
    }

    $docopsRoot = Get-Root docops
    if ($docopsRoot) {
        $python = Join-Path $docopsRoot '.venv/Scripts/python.exe'
        $cluster = Join-Path $docopsRoot '.runtime/postgres/PG_VERSION'
        Write-Host ("DocOps Python: " + $(if (Test-Path $python -PathType Leaf) { 'disponible' } else { 'falta .venv' }))
        Write-Host ("DocOps PostgreSQL local: " + $(if (Test-Path $cluster) { 'clúster inicializado' } else { 'requiere inicialización confirmada' }))
    }

    $visionRoot = Get-Root visionline
    if ($visionRoot) {
        $python = Join-Path $visionRoot '.venv/Scripts/python.exe'
        $cluster = Join-Path $visionRoot '.pgdata/PG_VERSION'
        $dotenv = Join-Path $visionRoot '.env'
        Write-Host ("VisionLine Python: " + $(if (Test-Path $python -PathType Leaf) { 'disponible' } else { 'falta .venv' }))
        if ((Test-Path $cluster) -and (Test-Path $dotenv)) { Write-Host 'VisionLine PostgreSQL local: clúster y .env detectados.' }
        elseif (-not (Test-Path $cluster) -and -not (Test-Path $dotenv)) { Write-Host 'VisionLine PostgreSQL local: requiere inicialización confirmada.' }
        else { Write-Host 'VisionLine PostgreSQL local: configuración incompleta; no se modificará.' -ForegroundColor Yellow }
    }

    $autopackRoot = Get-Root autopack
    if ($autopackRoot) {
        $python = Join-Path $autopackRoot '.venv-core/Scripts/python.exe'
        Write-Host ("AutoPack runtime: " + $(if (Test-Path $python -PathType Leaf) { '.venv-core detectado' } else { 'falta .venv-core' }))
    }

    $inventoryRoot = Get-Root inventoryops
    if ($inventoryRoot) {
        $configuredNode = [string]$script:Cfg.RuntimePaths.Node
        if ($configuredNode) {
            $nodePath = if ([IO.Path]::IsPathRooted($configuredNode)) { $configuredNode } else { Join-Path $script:PortfolioRoot $configuredNode }
            $inventoryNodeVersion = Get-ExecutableText $nodePath @('--version')
        }
        else {
            $inventoryNodeVersion = Get-CommandText 'node.exe' @('--version')
        }

        if ($inventoryNodeVersion -match '^v24\.\d+\.\d+

    Write-Host ([Environment]::NewLine + "PowerShell: $($PSVersionTable.PSVersion)")
    Write-Host 'Diagnóstico de solo lectura: no inicia ni detiene servicios, no migra bases y no modifica archivos.'
}

function Start-All {
    Open-PortfolioLab
    foreach ($id in @('inventoryops','autopack','docops','visionline','decisionops')) {
        Start-ProjectWindow $id
        Start-Sleep -Milliseconds 400
    }
    Write-Host 'Ventanas abiertas. Atiende las confirmaciones iniciales en cada terminal.' -ForegroundColor Green
}

if ($RunProject) {
    try {
        Invoke-Project $RunProject
    }
    catch {
        Write-Host "No se pudo iniciar $RunProject : $($_.Exception.Message)" -ForegroundColor Red
        Write-Host 'No se instalaron runtimes ni se modificó configuración global.'
        exit 1
    }
    return
}

if ($CheckOnly) {
    Show-Status
    return
}

if ($StartAll) {
    try {
        Start-All
    }
    catch {
        Write-Host $_.Exception.Message -ForegroundColor Red
        exit 1
    }
    return
}

while ($true) {
    Clear-Host
    Write-Host 'PORTFOLIOLAB — CENTRO DE EJECUCIÓN' -ForegroundColor Cyan
    Write-Host 'Cada aplicación se inicia localmente en una terminal independiente.' -ForegroundColor DarkGray
    Write-Host ''
    Write-Host '1. Abrir PortfolioLab'
    Write-Host '2. Iniciar InventoryOps'
    Write-Host '3. Iniciar AutoPack (Diagnóstico)'
    Write-Host '4. Iniciar DocOps QA'
    Write-Host '5. Iniciar VisionLine'
    Write-Host '6. Iniciar DecisionOps'
    Write-Host '7. Iniciar todos los proyectos disponibles'
    Write-Host '8. Abrir carpeta DevelopAnything (skill)'
    Write-Host '9. Comprobar rutas y runtimes'
    Write-Host '0. Salir'

    $choice = Read-Host 'Selecciona una opción'
    try {
        switch ($choice) {
            '1' { Open-PortfolioLab; Read-Host 'Presiona Enter para continuar' }
            '2' { Start-ProjectWindow inventoryops }
            '3' { Start-ProjectWindow autopack }
            '4' { Start-ProjectWindow docops }
            '5' { Start-ProjectWindow visionline }
            '6' { Start-ProjectWindow decisionops }
            '7' { Start-All; Read-Host 'Presiona Enter para volver al menú' }
            '8' { Open-DevelopAnything; Read-Host 'Presiona Enter para continuar' }
            '9' { Show-Status; Read-Host 'Presiona Enter para continuar' }
            '0' { exit 0 }
            default {
                Write-Host 'Opción no válida.' -ForegroundColor Yellow
                Start-Sleep -Seconds 1
            }
        }
    }
    catch {
        Write-Host $_.Exception.Message -ForegroundColor Red
        Read-Host 'Presiona Enter para continuar'
    }
} -and [version]($inventoryNodeVersion.TrimStart('v')) -ge [version]'24.22.3') {
            Write-Host "InventoryOps runtime: $inventoryNodeVersion compatible." -ForegroundColor Green
        }
        else {
            Write-Host "InventoryOps runtime: no compatible. Requiere Node 24.22.3+ en 24.x. Detectado: $inventoryNodeVersion" -ForegroundColor Yellow
        }
    }

    Write-Host ([Environment]::NewLine + "PowerShell: $($PSVersionTable.PSVersion)")
    Write-Host 'Diagnóstico de solo lectura: no inicia ni detiene servicios, no migra bases y no modifica archivos.'
}

function Start-All {
    Open-PortfolioLab
    foreach ($id in @('inventoryops','autopack','docops','visionline','decisionops')) {
        Start-ProjectWindow $id
        Start-Sleep -Milliseconds 400
    }
    Write-Host 'Ventanas abiertas. Atiende las confirmaciones iniciales en cada terminal.' -ForegroundColor Green
}

if ($RunProject) {
    try {
        Invoke-Project $RunProject
    }
    catch {
        Write-Host "No se pudo iniciar $RunProject : $($_.Exception.Message)" -ForegroundColor Red
        Write-Host 'No se instalaron runtimes ni se modificó configuración global.'
        exit 1
    }
    return
}

if ($CheckOnly) {
    Show-Status
    return
}

if ($StartAll) {
    try {
        Start-All
    }
    catch {
        Write-Host $_.Exception.Message -ForegroundColor Red
        exit 1
    }
    return
}

while ($true) {
    Clear-Host
    Write-Host 'PORTFOLIOLAB — CENTRO DE EJECUCIÓN' -ForegroundColor Cyan
    Write-Host 'Cada aplicación se inicia localmente en una terminal independiente.' -ForegroundColor DarkGray
    Write-Host ''
    Write-Host '1. Abrir PortfolioLab'
    Write-Host '2. Iniciar InventoryOps'
    Write-Host '3. Iniciar AutoPack (Diagnóstico)'
    Write-Host '4. Iniciar DocOps QA'
    Write-Host '5. Iniciar VisionLine'
    Write-Host '6. Iniciar DecisionOps'
    Write-Host '7. Iniciar todos los proyectos disponibles'
    Write-Host '8. Abrir carpeta DevelopAnything (skill)'
    Write-Host '9. Comprobar rutas y runtimes'
    Write-Host '0. Salir'

    $choice = Read-Host 'Selecciona una opción'
    try {
        switch ($choice) {
            '1' { Open-PortfolioLab; Read-Host 'Presiona Enter para continuar' }
            '2' { Start-ProjectWindow inventoryops }
            '3' { Start-ProjectWindow autopack }
            '4' { Start-ProjectWindow docops }
            '5' { Start-ProjectWindow visionline }
            '6' { Start-ProjectWindow decisionops }
            '7' { Start-All; Read-Host 'Presiona Enter para volver al menú' }
            '8' { Open-DevelopAnything; Read-Host 'Presiona Enter para continuar' }
            '9' { Show-Status; Read-Host 'Presiona Enter para continuar' }
            '0' { exit 0 }
            default {
                Write-Host 'Opción no válida.' -ForegroundColor Yellow
                Start-Sleep -Seconds 1
            }
        }
    }
    catch {
        Write-Host $_.Exception.Message -ForegroundColor Red
        Read-Host 'Presiona Enter para continuar'
    }
}