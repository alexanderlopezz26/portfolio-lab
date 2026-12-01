[CmdletBinding()]
param(
    [ValidateSet('autopack','inventoryops','docops','visionline','decisionops')][string]$RunProject,
    [switch]$StartAll,
    [switch]$CheckOnly
)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { Write-Host 'Se requiere PowerShell 7.' -ForegroundColor Red; exit 1 }

$script:Home = Split-Path -Parent $PSScriptRoot
$script:Parent = Split-Path -Parent $script:Home
$script:Cfg = @{
    Roots = @{}
    Ports = @{ inventoryops=4310; autopack=8876; decisionops=8001; docops=8002; visionline=8003 }
    Db = @{ PostgresBin='C:\Program Files\PostgreSQL\18\bin'; decisionOpsPort=5432; docOpsPort=56438; visionLinePort=56387 }
}
$cfgPath = Join-Path $script:Home 'local/launcher-settings.json'
if (Test-Path -LiteralPath $cfgPath) {
    $custom = Get-Content -LiteralPath $cfgPath -Raw | ConvertFrom-Json
    if ($custom.projectRoots) { foreach ($p in $custom.projectRoots.PSObject.Properties) { $script:Cfg.Roots[$p.Name] = [string]$p.Value } }
    if ($custom.ports) { foreach ($p in $custom.ports.PSObject.Properties) { $n=[int]$p.Value; if($n -lt 1024 -or $n -gt 65535){throw 'Puerto inválido en launcher-settings.json'}; $script:Cfg.Ports[$p.Name]=$n } }
    if ($custom.database) { foreach ($p in $custom.database.PSObject.Properties) { $script:Cfg.Db[$p.Name]=$p.Value } }
}
$script:Aliases = @{
    autopack=@('AutoPack v1','AutoPack','autopack')
    decisionops=@('Decisionops','DecisionOps','decisionops')
    docops=@('Docops-qa','DocOps-QA','docops-qa')
    inventoryops=@('InventoryOps','inventoryops')
    visionline=@('Visionline-edge-qa','Visionline-edge','VisionLine-edge-qa')
    'develop-anything'=@('DevelopAnithing','DevelopAnything','develop-anything')
}
$script:Markers = @{
    autopack='servidor_hmi.py'; decisionops='config/settings.py'
    docops='documents/management/commands/create_operator.py'; inventoryops='app.mjs'
    visionline='visionline/settings.py'; 'develop-anything'='skills/develop-anything/SKILL.md'
}

function Get-Root([string]$id) {
    if ($id -eq 'portfolio-lab') { return $script:Home }
    $marker=$script:Markers[$id]
    if (-not $marker) { return $null }
    if ($script:Cfg.Roots.ContainsKey($id)) {
        $v=[string]$script:Cfg.Roots[$id]
        $p=if([IO.Path]::IsPathRooted($v)){$v}else{Join-Path $script:Parent $v}
        if(Test-Path -LiteralPath (Join-Path $p $marker) -PathType Leaf){return (Resolve-Path -LiteralPath $p).Path}
        return $null
    }
    foreach($folder in $script:Aliases[$id]){
        $p=Join-Path $script:Parent $folder
        if(Test-Path -LiteralPath (Join-Path $p $marker) -PathType Leaf){return (Resolve-Path -LiteralPath $p).Path}
    }
    return $null
}
function Test-Port([int]$port) {
    $c=[Net.Sockets.TcpClient]::new()
    try{$a=$c.BeginConnect('127.0.0.1',$port,$null,$null);if(-not $a.AsyncWaitHandle.WaitOne(250)){return $false};$c.EndConnect($a);return $c.Connected}
    catch{return $false} finally{$c.Dispose()}
}
function Wait-Port([int]$port) {
    $timer=[Diagnostics.Stopwatch]::StartNew()
    while($timer.Elapsed.TotalSeconds -lt 30){if(Test-Port $port){return $true};Start-Sleep -Milliseconds 300}
    return $false
}
function Confirm-Local([string]$message) { return ((Read-Host "$message (s/N)") -match '^(s|si|sí|y|yes)$') }

function Invoke-Python([string]$root,[string]$python,[string[]]$Arguments) {
    Push-Location $root
    try { & $python @Arguments; if($LASTEXITCODE -ne 0){throw "Falló: $($Arguments -join ' ')"} }
    finally { Pop-Location }
}
function Get-UserCount([string]$root,[string]$python,[string]$expression) {
    Push-Location $root
    try {
        $out=& $python manage.py shell -c $expression
        if($LASTEXITCODE -ne 0){throw 'No se pudo consultar las cuentas locales.'}
        $count=$out | ForEach-Object { if("$_" -match '^\s*(\d+)\s*$'){[int]$Matches[1]} } | Select-Object -Last 1
        if($null -eq $count){throw 'Django no devolvió el conteo de cuentas.'}
        return [int]$count
    } finally { Pop-Location }
}
function Start-WebProcess([string]$name,[string]$root,[string]$exe,[string[]]$Arguments,[int]$port,[string]$url) {
    if(Test-Port $port){throw "El puerto $port ya está ocupado. Cierra ese servicio o cambia el puerto en local/launcher-settings.json."}
    Write-Host "Iniciando $name en $url" -ForegroundColor Cyan
    $p=Start-Process -FilePath $exe -ArgumentList $Arguments -WorkingDirectory $root -NoNewWindow -PassThru
    try {
        if(Wait-Port $port){try{Start-Process -FilePath $url}catch{Write-Warning "Abre manualmente $url"}}
        else{$p.Refresh();if($p.HasExited){throw "$name terminó antes de abrir el puerto (código $($p.ExitCode))."};Write-Warning "El puerto $port no respondió en 30 s; revisa esta terminal."}
        Wait-Process -Id $p.Id
        $p.Refresh()
        if($p.ExitCode -ne 0){Write-Warning "$name terminó con código $($p.ExitCode)."}
    } finally {try{$p.Refresh();if(-not $p.HasExited){Stop-Process -Id $p.Id -Force}}catch{}}
}

function Start-InventoryOps {
    $root=Get-Root inventoryops;if(-not $root){throw 'No se encontró InventoryOps junto a PortfolioLab.'}
    $node=Get-Command node.exe -ErrorAction SilentlyContinue;if(-not $node){throw 'Falta Node.js 24.22.3 o posterior de la rama 24.'}
    $v=(& $node.Source --version).Trim()
    if($LASTEXITCODE -ne 0 -or $v -notmatch '^v24\.\d+\.\d+$' -or [version]($v.TrimStart('v')) -lt [version]'24.22.3'){throw "InventoryOps requiere Node.js 24.22.3+ en 24.x; detectado $v."}
    $port=[int]$script:Cfg.Ports.inventoryops;$env:INVENTORY_PORT=[string]$port
    Start-WebProcess InventoryOps $root $node.Source @('--disable-warning=ExperimentalWarning','app.mjs') $port "http://127.0.0.1:$port"
}
function Get-AutoPython {
    $py=Get-Command py.exe -ErrorAction SilentlyContinue
    if($py){foreach($series in @('3.15','3.11')){$null=& $py.Source "-$series" -S -c "import sys; raise SystemExit(0 if sys.version_info.major==3 and sys.version_info.minor in (11,15) else 1)" 2>$null;if($LASTEXITCODE -eq 0){return @{exe=$py.Source;prefix=@("-$series",'-S')}}}}
    $python=Get-Command python.exe -ErrorAction SilentlyContinue
    if($python){$null=& $python.Source -S -c "import sys; raise SystemExit(0 if sys.version_info.major==3 and sys.version_info.minor in (11,15) else 1)" 2>$null;if($LASTEXITCODE -eq 0){return @{exe=$python.Source;prefix=@('-S')}}}
    throw 'AutoPack Diagnostics requiere Python 3.15 o 3.11. No se instaló nada.'
}
function Start-AutoPack {
    $root=Get-Root autopack;if(-not $root){throw 'No se encontró AutoPack v1 junto a PortfolioLab.'}
    $py=Get-AutoPython;$port=[int]$script:Cfg.Ports.autopack;$runArgs=@();$runArgs+=$py.prefix
    $runArgs+=@('servidor_hmi.py','--puerto',[string]$port,'--vista','diagnostics','--registros','.autopack-local/portfolio-launcher')
    Start-WebProcess 'AutoPack Diagnostics' $root $py.exe $runArgs $port "http://127.0.0.1:$port/?vista=diagnostics"
}

function Start-DocOps {
    $root=Get-Root docops;if(-not $root){throw 'No se encontró DocOps QA junto a PortfolioLab.'}
    $python=Join-Path $root '.venv/Scripts/python.exe';if(-not(Test-Path $python -PathType Leaf)){throw 'DocOps no tiene .venv. Sigue su README; el lanzador no instala dependencias.'}
    $pgbin=[string]$script:Cfg.Db.PostgresBin;$dbScript=Join-Path $root 'scripts/start_local_db.ps1'
    if(-not(Test-Path (Join-Path $pgbin 'pg_ctl.exe')) -or -not(Test-Path $dbScript)){throw "No se encontraron PostgreSQL 18 y el script local. Ruta esperada: $pgbin"}
    $cluster=Join-Path $root '.runtime/postgres';$new= -not(Test-Path (Join-Path $cluster 'PG_VERSION'))
    if($new -and -not(Confirm-Local 'DocOps inicializará su propio PostgreSQL local y generará credenciales privadas. ¿Continuar?')){throw 'Se canceló la inicialización de DocOps.'}
    & $dbScript -PostgresBin $pgbin -Port ([int]$script:Cfg.Db.docOpsPort)
    if(-not $?){throw 'No se pudo iniciar PostgreSQL de DocOps.'}
    $localEnv=Join-Path $root '.runtime/local-env.ps1';if(-not(Test-Path $localEnv)){throw 'No se creó el entorno local de DocOps.'}
    $allowedEnv=@('DOCOPS_DB_PORT','DOCOPS_DB_NAME','DOCOPS_DB_USER','DOCOPS_DB_PASSWORD','DOCOPS_SECRET_KEY','DOCOPS_DEBUG')
    foreach($line in Get-Content -LiteralPath $localEnv){
        if([string]::IsNullOrWhiteSpace($line)){continue}
        if($line -notmatch '^\$env:([A-Z0-9_]+)\s*=\s*''([^'']*)''\s*
    $tess=Join-Path $root '.runtime/msys64/ucrt64/bin/tesseract.exe'
    if(Test-Path $tess){$env:DOCOPS_TESSERACT=$tess}
    elseif(-not $env:DOCOPS_TESSERACT){$cmd=Get-Command tesseract.exe -ErrorAction SilentlyContinue;if($cmd){$env:DOCOPS_TESSERACT=$cmd.Source}else{Write-Warning 'Tesseract no está disponible; el OCR de escaneos no funcionará hasta configurarlo.'}}
    Invoke-Python $root $python @('manage.py','migrate','--noinput')
    $users=Get-UserCount $root $python "from django.contrib.auth import get_user_model; print(get_user_model().objects.count())"
    if($users -eq 0){if(Confirm-Local "No hay operadores. ¿Crear el operador local 'demo'?"){Invoke-Python $root $python @('manage.py','create_operator','demo')}else{Write-Warning 'Crea después un operador con manage.py create_operator demo.'}}
    $env:DOCOPS_DEBUG='1';$port=[int]$script:Cfg.Ports.docops
    Start-WebProcess 'DocOps QA' $root $python @('manage.py','runserver','--noreload',"127.0.0.1:$port") $port "http://127.0.0.1:$port"
}

function Start-VisionLine {
    $root=Get-Root visionline;if(-not $root){throw 'No se encontró VisionLine junto a PortfolioLab.'}
    $python=Join-Path $root '.venv/Scripts/python.exe';if(-not(Test-Path $python -PathType Leaf)){throw 'VisionLine no tiene .venv. Sigue su README; el lanzador no instala dependencias.'}
    $pgbin=[string]$script:Cfg.Db.PostgresBin;$pgctl=Join-Path $pgbin 'pg_ctl.exe';$dbScript=Join-Path $root 'scripts/local-db.ps1'
    if(-not(Test-Path $pgctl) -or -not(Test-Path $dbScript)){throw "No se encontraron PostgreSQL 18 y el script local. Ruta esperada: $pgbin"}
    $cluster=Join-Path $root '.pgdata';$dotenv=Join-Path $root '.env';$hasCluster=Test-Path (Join-Path $cluster 'PG_VERSION');$hasEnv=Test-Path $dotenv
    if(-not $hasCluster -and -not $hasEnv){
        if(-not(Confirm-Local 'VisionLine inicializará su PostgreSQL local y generará credenciales privadas. ¿Continuar?')){throw 'Se canceló la inicialización de VisionLine.'}
        & $dbScript -Action Initialize -Bin $pgbin -Port ([int]$script:Cfg.Db.visionLinePort);if(-not $?){throw 'Falló la inicialización de VisionLine.'}
    }elseif($hasCluster -and $hasEnv){
        & $pgctl status -D $cluster *> $null
        if($LASTEXITCODE -ne 0){& $dbScript -Action Start -Bin $pgbin -Port ([int]$script:Cfg.Db.visionLinePort);if(-not $?){throw 'Falló el arranque de PostgreSQL de VisionLine.'}}
        else{Write-Host 'PostgreSQL de VisionLine ya está activo.'}
    }else{throw 'La configuración de VisionLine está incompleta (.pgdata y .env deben existir juntos). No se modificó.'}
    Invoke-Python $root $python @('manage.py','migrate','--noinput')
    $demo=Join-Path $root 'data/demo';$model=Join-Path $root 'artifacts/demo.json'
    if(-not(Test-Path $model)){
        if(Test-Path $demo){throw 'Existe data/demo pero falta artifacts/demo.json. No sobrescribiré datos; revisa el README y termina el freeze manualmente.'}
        Invoke-Python $root $python @('-m','visionline.dataset','demo','data/demo')
        New-Item -ItemType Directory -Force -Path (Join-Path $root 'artifacts') | Out-Null
        Invoke-Python $root $python @('-m','visionline.dataset','freeze','data/demo','artifacts/demo.json','--kind','synthetic')
    }
    $port=[int]$script:Cfg.Ports.visionline
    Start-WebProcess VisionLine $root $python @('manage.py','runserver','--insecure','--noreload',"127.0.0.1:$port") $port "http://127.0.0.1:$port"
}

function Start-DecisionOps {
    $root=Get-Root decisionops;if(-not $root){throw 'No se encontró DecisionOps junto a PortfolioLab.'}
    $python=Join-Path $root '.venv/Scripts/python.exe';if(-not(Test-Path $python -PathType Leaf)){throw 'DecisionOps no tiene .venv. Sigue su README; el lanzador no instala dependencias.'}
    $hadPassword= -not [string]::IsNullOrEmpty($env:PGPASSWORD);$hadKey= -not [string]::IsNullOrEmpty($env:DJANGO_SECRET_KEY)
    try {
        $env:PGHOST='127.0.0.1';$env:PGPORT=[string]$script:Cfg.Db.decisionOpsPort;$env:PGDATABASE='decisionops';$env:PGUSER='decisionops'
        if(-not $hadPassword){
            $secure=Read-Host 'Contraseña del rol local PostgreSQL decisionops (entrada oculta)' -AsSecureString
            if($secure.Length -eq 0){throw 'Se requiere la contraseña local de PostgreSQL.'}
            $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
            try{$env:PGPASSWORD=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)}
            finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr);$secure.Dispose()}
        }
        if(-not $hadKey){
            $bytes=New-Object byte[] 48;$rng=[Security.Cryptography.RandomNumberGenerator]::Create()
            try{$rng.GetBytes($bytes)}finally{$rng.Dispose()}
            $env:DJANGO_SECRET_KEY=[Convert]::ToBase64String($bytes)
            Write-Host 'Se generó una clave Django temporal para este proceso.'
        }
        $env:DJANGO_DEBUG='1'
        Write-Host 'DecisionOps exige PostgreSQL 18.7 o posterior en la serie 18.'
        Invoke-Python $root $python @('manage.py','check_local_database')
        Invoke-Python $root $python @('manage.py','migrate','--noinput')
        $admins=Get-UserCount $root $python "from django.contrib.auth import get_user_model; print(get_user_model().objects.filter(is_superuser=True).count())"
        if($admins -eq 0){if(Confirm-Local 'No existe superusuario. ¿Ejecutar createsuperuser?'){Invoke-Python $root $python @('manage.py','createsuperuser')}else{Write-Warning 'Crea después un administrador con manage.py createsuperuser.'}}
        $port=[int]$script:Cfg.Ports.decisionops
        Start-WebProcess DecisionOps $root $python @('manage.py','runserver','--noreload',"127.0.0.1:$port") $port "http://127.0.0.1:$port"
    } finally {
        if(-not $hadPassword){Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue}
        if(-not $hadKey){Remove-Item Env:DJANGO_SECRET_KEY -ErrorAction SilentlyContinue}
    }
}

function Invoke-Project([string]$id) {
    switch($id){
        'inventoryops'{Start-InventoryOps}
        'autopack'{Start-AutoPack}
        'docops'{Start-DocOps}
        'visionline'{Start-VisionLine}
        'decisionops'{Start-DecisionOps}
        default{throw "Proyecto desconocido: $id"}
    }
}
function Start-ProjectWindow([string]$id) {
    if(-not(Get-Root $id)){Write-Warning "$id no se encontró. Revisa nombres de carpetas o local/launcher-settings.json.";return}
    $shell=Join-Path $PSHOME 'pwsh.exe';$file=(Resolve-Path -LiteralPath $PSCommandPath).Path
    $line='-NoProfile -ExecutionPolicy Bypass -NoExit -File "'+$file+'" -RunProject '+$id
    Start-Process -FilePath $shell -ArgumentList $line -WorkingDirectory $script:Home
}
function Open-PortfolioLab {
    $local=Join-Path $script:Home 'local/index.html';$demo=Join-Path $script:Home 'index.html'
    $target=if(Test-Path $local){$local}else{$demo}
    if(-not(Test-Path $target)){throw 'No se encontró index.html de PortfolioLab.'}
    Start-Process -FilePath $target
}
function Open-DevelopAnything {
    $root=Get-Root 'develop-anything';if(-not $root){throw 'No se encontró DevelopAnything.'}
    Start-Process -FilePath 'explorer.exe' -ArgumentList $root
    Write-Host 'DevelopAnything es una skill de Codex, no un servidor de aplicación.'
}
function Show-Status {
    Write-Host 'PortfolioLab Launcher — detección local' -ForegroundColor Cyan
    foreach($id in @('portfolio-lab','inventoryops','autopack','docops','visionline','decisionops','develop-anything')){
        $p=Get-Root $id;if($p){Write-Host "[ENCONTRADO] $id  $p" -ForegroundColor Green}else{Write-Host "[FALTA] $id" -ForegroundColor Yellow}
    }
    $node=Get-Command node.exe -ErrorAction SilentlyContinue;if($node){$nodeVersion=& $node.Source --version;Write-Host "Node: $nodeVersion"}else{Write-Host 'Node: no encontrado'}
    $py=Get-Command py.exe -ErrorAction SilentlyContinue;if($py){$v=& $py.Source -3.15 --version 2>$null;if($LASTEXITCODE -eq 0){Write-Host "Python: $v"}else{Write-Host 'Python 3.15: no encontrado'}}else{Write-Host 'py.exe: no encontrado'}
    $pg=[string]$script:Cfg.Db.PostgresBin;if(Test-Path (Join-Path $pg 'pg_ctl.exe')){Write-Host "PostgreSQL tools: $pg"}else{Write-Host "PostgreSQL tools: no encontrados en $pg" -ForegroundColor Yellow}
    Write-Host "PowerShell: $($PSVersionTable.PSVersion)"
    Write-Host 'Esta comprobación no instala ni inicia servicios.'
}
function Start-All {
    Open-PortfolioLab
    foreach($id in @('inventoryops','autopack','docops','visionline','decisionops')){Start-ProjectWindow $id;Start-Sleep -Milliseconds 400}
    Write-Host 'Ventanas abiertas. Atiende las confirmaciones iniciales en cada terminal.' -ForegroundColor Green
}

if($RunProject){try{Invoke-Project $RunProject}catch{Write-Host "No se pudo iniciar $RunProject : $($_.Exception.Message)" -ForegroundColor Red;Write-Host 'No se instalaron runtimes ni se modificó configuración global.'};return}
if($CheckOnly){Show-Status;return}
if($StartAll){try{Start-All}catch{Write-Host $_.Exception.Message -ForegroundColor Red};return}

while($true){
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
    $choice=Read-Host 'Selecciona una opción'
    try {
        switch($choice){
            '1'{Open-PortfolioLab;Read-Host 'Presiona Enter para continuar'}
            '2'{Start-ProjectWindow inventoryops}
            '3'{Start-ProjectWindow autopack}
            '4'{Start-ProjectWindow docops}
            '5'{Start-ProjectWindow visionline}
            '6'{Start-ProjectWindow decisionops}
            '7'{Start-All;Read-Host 'Presiona Enter para volver al menú'}
            '8'{Open-DevelopAnything;Read-Host 'Presiona Enter para continuar'}
            '9'{Show-Status;Read-Host 'Presiona Enter para continuar'}
            '0'{exit 0}
            default{Write-Host 'Opción no válida.' -ForegroundColor Yellow;Start-Sleep -Seconds 1}
        }
    } catch {Write-Host $_.Exception.Message -ForegroundColor Red;Read-Host 'Presiona Enter para continuar'}
}
){throw 'El archivo de entorno local de DocOps no tiene el formato esperado; no se ejecutó.'}
        $key=$Matches[1]
        if($key -notin $allowedEnv){throw "Variable no permitida en el entorno local de DocOps: $key"}
        Set-Item -Path ("Env:" + $key) -Value $Matches[2]
    }
    $tess=Join-Path $root '.runtime/msys64/ucrt64/bin/tesseract.exe'
    if(Test-Path $tess){$env:DOCOPS_TESSERACT=$tess}
    elseif(-not $env:DOCOPS_TESSERACT){$cmd=Get-Command tesseract.exe -ErrorAction SilentlyContinue;if($cmd){$env:DOCOPS_TESSERACT=$cmd.Source}else{Write-Warning 'Tesseract no está disponible; el OCR de escaneos no funcionará hasta configurarlo.'}}
    Invoke-Python $root $python @('manage.py','migrate','--noinput')
    $users=Get-UserCount $root $python "from django.contrib.auth import get_user_model; print(get_user_model().objects.count())"
    if($users -eq 0){if(Confirm-Local "No hay operadores. ¿Crear el operador local 'demo'?"){Invoke-Python $root $python @('manage.py','create_operator','demo')}else{Write-Warning 'Crea después un operador con manage.py create_operator demo.'}}
    $env:DOCOPS_DEBUG='1';$port=[int]$script:Cfg.Ports.docops
    Start-WebProcess 'DocOps QA' $root $python @('manage.py','runserver','--noreload',"127.0.0.1:$port") $port "http://127.0.0.1:$port"
}

function Start-VisionLine {
    $root=Get-Root visionline;if(-not $root){throw 'No se encontró VisionLine junto a PortfolioLab.'}
    $python=Join-Path $root '.venv/Scripts/python.exe';if(-not(Test-Path $python -PathType Leaf)){throw 'VisionLine no tiene .venv. Sigue su README; el lanzador no instala dependencias.'}
    $pgbin=[string]$script:Cfg.Db.PostgresBin;$pgctl=Join-Path $pgbin 'pg_ctl.exe';$dbScript=Join-Path $root 'scripts/local-db.ps1'
    if(-not(Test-Path $pgctl) -or -not(Test-Path $dbScript)){throw "No se encontraron PostgreSQL 18 y el script local. Ruta esperada: $pgbin"}
    $cluster=Join-Path $root '.pgdata';$dotenv=Join-Path $root '.env';$hasCluster=Test-Path (Join-Path $cluster 'PG_VERSION');$hasEnv=Test-Path $dotenv
    if(-not $hasCluster -and -not $hasEnv){
        if(-not(Confirm-Local 'VisionLine inicializará su PostgreSQL local y generará credenciales privadas. ¿Continuar?')){throw 'Se canceló la inicialización de VisionLine.'}
        & $dbScript -Action Initialize -Bin $pgbin -Port ([int]$script:Cfg.Db.visionLinePort);if(-not $?){throw 'Falló la inicialización de VisionLine.'}
    }elseif($hasCluster -and $hasEnv){
        & $pgctl status -D $cluster *> $null
        if($LASTEXITCODE -ne 0){& $dbScript -Action Start -Bin $pgbin -Port ([int]$script:Cfg.Db.visionLinePort);if(-not $?){throw 'Falló el arranque de PostgreSQL de VisionLine.'}}
        else{Write-Host 'PostgreSQL de VisionLine ya está activo.'}
    }else{throw 'La configuración de VisionLine está incompleta (.pgdata y .env deben existir juntos). No se modificó.'}
    Invoke-Python $root $python @('manage.py','migrate','--noinput')
    $demo=Join-Path $root 'data/demo';$model=Join-Path $root 'artifacts/demo.json'
    if(-not(Test-Path $model)){
        if(Test-Path $demo){throw 'Existe data/demo pero falta artifacts/demo.json. No sobrescribiré datos; revisa el README y termina el freeze manualmente.'}
        Invoke-Python $root $python @('-m','visionline.dataset','demo','data/demo')
        New-Item -ItemType Directory -Force -Path (Join-Path $root 'artifacts') | Out-Null
        Invoke-Python $root $python @('-m','visionline.dataset','freeze','data/demo','artifacts/demo.json','--kind','synthetic')
    }
    $port=[int]$script:Cfg.Ports.visionline
    Start-WebProcess VisionLine $root $python @('manage.py','runserver','--insecure','--noreload',"127.0.0.1:$port") $port "http://127.0.0.1:$port"
}

function Start-DecisionOps {
    $root=Get-Root decisionops;if(-not $root){throw 'No se encontró DecisionOps junto a PortfolioLab.'}
    $python=Join-Path $root '.venv/Scripts/python.exe';if(-not(Test-Path $python -PathType Leaf)){throw 'DecisionOps no tiene .venv. Sigue su README; el lanzador no instala dependencias.'}
    $hadPassword= -not [string]::IsNullOrEmpty($env:PGPASSWORD);$hadKey= -not [string]::IsNullOrEmpty($env:DJANGO_SECRET_KEY)
    try {
        $env:PGHOST='127.0.0.1';$env:PGPORT=[string]$script:Cfg.Db.decisionOpsPort;$env:PGDATABASE='decisionops';$env:PGUSER='decisionops'
        if(-not $hadPassword){
            $secure=Read-Host 'Contraseña del rol local PostgreSQL decisionops (entrada oculta)' -AsSecureString
            if($secure.Length -eq 0){throw 'Se requiere la contraseña local de PostgreSQL.'}
            $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
            try{$env:PGPASSWORD=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)}
            finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr);$secure.Dispose()}
        }
        if(-not $hadKey){
            $bytes=New-Object byte[] 48;$rng=[Security.Cryptography.RandomNumberGenerator]::Create()
            try{$rng.GetBytes($bytes)}finally{$rng.Dispose()}
            $env:DJANGO_SECRET_KEY=[Convert]::ToBase64String($bytes)
            Write-Host 'Se generó una clave Django temporal para este proceso.'
        }
        $env:DJANGO_DEBUG='1'
        Write-Host 'DecisionOps exige PostgreSQL 18.7 o posterior en la serie 18.'
        Invoke-Python $root $python @('manage.py','check_local_database')
        Invoke-Python $root $python @('manage.py','migrate','--noinput')
        $admins=Get-UserCount $root $python "from django.contrib.auth import get_user_model; print(get_user_model().objects.filter(is_superuser=True).count())"
        if($admins -eq 0){if(Confirm-Local 'No existe superusuario. ¿Ejecutar createsuperuser?'){Invoke-Python $root $python @('manage.py','createsuperuser')}else{Write-Warning 'Crea después un administrador con manage.py createsuperuser.'}}
        $port=[int]$script:Cfg.Ports.decisionops
        Start-WebProcess DecisionOps $root $python @('manage.py','runserver','--noreload',"127.0.0.1:$port") $port "http://127.0.0.1:$port"
    } finally {
        if(-not $hadPassword){Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue}
        if(-not $hadKey){Remove-Item Env:DJANGO_SECRET_KEY -ErrorAction SilentlyContinue}
    }
}

function Invoke-Project([string]$id) {
    switch($id){
        'inventoryops'{Start-InventoryOps}
        'autopack'{Start-AutoPack}
        'docops'{Start-DocOps}
        'visionline'{Start-VisionLine}
        'decisionops'{Start-DecisionOps}
        default{throw "Proyecto desconocido: $id"}
    }
}
function Start-ProjectWindow([string]$id) {
    if(-not(Get-Root $id)){Write-Warning "$id no se encontró. Revisa nombres de carpetas o local/launcher-settings.json.";return}
    $shell=Join-Path $PSHOME 'pwsh.exe';$file=(Resolve-Path -LiteralPath $PSCommandPath).Path
    $line='-NoProfile -ExecutionPolicy Bypass -NoExit -File "'+$file+'" -RunProject '+$id
    Start-Process -FilePath $shell -ArgumentList $line -WorkingDirectory $script:Home
}
function Open-PortfolioLab {
    $local=Join-Path $script:Home 'local/index.html';$demo=Join-Path $script:Home 'index.html'
    $target=if(Test-Path $local){$local}else{$demo}
    if(-not(Test-Path $target)){throw 'No se encontró index.html de PortfolioLab.'}
    Start-Process -FilePath $target
}
function Open-DevelopAnything {
    $root=Get-Root 'develop-anything';if(-not $root){throw 'No se encontró DevelopAnything.'}
    Start-Process -FilePath 'explorer.exe' -ArgumentList $root
    Write-Host 'DevelopAnything es una skill de Codex, no un servidor de aplicación.'
}
function Show-Status {
    Write-Host 'PortfolioLab Launcher — detección local' -ForegroundColor Cyan
    foreach($id in @('portfolio-lab','inventoryops','autopack','docops','visionline','decisionops','develop-anything')){
        $p=Get-Root $id;if($p){Write-Host "[ENCONTRADO] $id  $p" -ForegroundColor Green}else{Write-Host "[FALTA] $id" -ForegroundColor Yellow}
    }
    $node=Get-Command node.exe -ErrorAction SilentlyContinue;if($node){$nodeVersion=& $node.Source --version;Write-Host "Node: $nodeVersion"}else{Write-Host 'Node: no encontrado'}
    $py=Get-Command py.exe -ErrorAction SilentlyContinue;if($py){$v=& $py.Source -3.15 --version 2>$null;if($LASTEXITCODE -eq 0){Write-Host "Python: $v"}else{Write-Host 'Python 3.15: no encontrado'}}else{Write-Host 'py.exe: no encontrado'}
    $pg=[string]$script:Cfg.Db.PostgresBin;if(Test-Path (Join-Path $pg 'pg_ctl.exe')){Write-Host "PostgreSQL tools: $pg"}else{Write-Host "PostgreSQL tools: no encontrados en $pg" -ForegroundColor Yellow}
    Write-Host "PowerShell: $($PSVersionTable.PSVersion)"
    Write-Host 'Esta comprobación no instala ni inicia servicios.'
}
function Start-All {
    Open-PortfolioLab
    foreach($id in @('inventoryops','autopack','docops','visionline','decisionops')){Start-ProjectWindow $id;Start-Sleep -Milliseconds 400}
    Write-Host 'Ventanas abiertas. Atiende las confirmaciones iniciales en cada terminal.' -ForegroundColor Green
}

if($RunProject){try{Invoke-Project $RunProject}catch{Write-Host "No se pudo iniciar $RunProject : $($_.Exception.Message)" -ForegroundColor Red;Write-Host 'No se instalaron runtimes ni se modificó configuración global.'};return}
if($CheckOnly){Show-Status;return}
if($StartAll){try{Start-All}catch{Write-Host $_.Exception.Message -ForegroundColor Red};return}

while($true){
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
    $choice=Read-Host 'Selecciona una opción'
    try {
        switch($choice){
            '1'{Open-PortfolioLab;Read-Host 'Presiona Enter para continuar'}
            '2'{Start-ProjectWindow inventoryops}
            '3'{Start-ProjectWindow autopack}
            '4'{Start-ProjectWindow docops}
            '5'{Start-ProjectWindow visionline}
            '6'{Start-ProjectWindow decisionops}
            '7'{Start-All;Read-Host 'Presiona Enter para volver al menú'}
            '8'{Open-DevelopAnything;Read-Host 'Presiona Enter para continuar'}
            '9'{Show-Status;Read-Host 'Presiona Enter para continuar'}
            '0'{exit 0}
            default{Write-Host 'Opción no válida.' -ForegroundColor Yellow;Start-Sleep -Seconds 1}
        }
    } catch {Write-Host $_.Exception.Message -ForegroundColor Red;Read-Host 'Presiona Enter para continuar'}
}
