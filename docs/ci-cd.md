# CI/CD — PortfolioLab

## Integración continua

El workflow `.github/workflows/ci.yml` se ejecuta en pull requests hacia `main`, pushes a `main` y mediante ejecución manual. Usa Windows porque el producto incluye un lanzador PowerShell para Windows.

El job:

1. Comprueba que datos privados de `local/`, archivos `.env` y respaldos de progreso no estén versionados.
2. Prepara Node.js 24 sin instalar dependencias del proyecto.
3. Ejecuta `node --test` para las pruebas de recolector, seguridad de rutas, historial, progreso y optimización.
4. Verifica la sintaxis de los módulos JavaScript.
5. Analiza el lanzador con el parser de PowerShell sin ejecutarlo, iniciar bases, instalar runtimes ni abrir servicios.
6. Ejecuta `scripts/smoke-browser.mjs` con Microsoft Edge headless en escritorio y móvil. El ensayo crea un directorio y perfil temporales, utiliza la demo sintética, bloquea la red y valida el catálogo, la academia y el respaldo de progreso.

El job solo necesita permisos `contents: read`. Checkout no conserva credenciales Git. No tiene secretos, acceso a repositorios hermanos, bases de datos ni artefactos privados. No genera paquetes distribuibles ni publica resultados con datos locales.

## Entorno local

Desde la raíz del repositorio:

```powershell
node --version
node --test
node --check app.js
node --check academy.js
node --check academy-core.js
node --check academy-content.js
node --check optimization.js
node --check scripts/catalog.mjs
node --check scripts/refresh.mjs
node --check scripts/smoke-browser.mjs
```

Para la comprobación del navegador, indica una ruta absoluta a Chromium o Edge ya instalado:

```powershell
node scripts/smoke-browser.mjs "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" desktop
node scripts/smoke-browser.mjs "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" mobile
```

El script de PowerShell del lanzador se puede analizar sin ejecutarlo:

```powershell
$tokens = $null
$errors = $null
[void][System.Management.Automation.Language.Parser]::ParseFile(
    (Resolve-Path "scripts/portfolio.ps1").Path,
    [ref]$tokens,
    [ref]$errors
)
if ($errors.Count) { $errors | Format-List; throw "Sintaxis PowerShell inválida." }
```

La actualización de la edición local mediante `node scripts/refresh.mjs` no forma parte del CI: depende de `local/config.json`, `local/approved.json` y `local/editorial.json`, que son privados por diseño. Nunca se deben crear fixtures que contengan rutas reales, credenciales o contenido de las carpetas hermanas.

## Despliegue continuo

**CD permanece deshabilitado deliberadamente.** PortfolioLab es un catálogo de uso local/offline; la edición personal reside en `local/`, y su lanzador administra aplicaciones en `127.0.0.1` junto a datos locales. No hay un destino público aprobado ni necesidad técnica de publicar esta edición.

GitHub Pages, hosting estático o un pipeline de publicación ampliarían la superficie de exposición y podrían convertir una copia privada en un producto público sin control. No se configura publicación automática, release ni despliegue.

Para habilitar CD en el futuro se requiere una decisión separada que defina un destino aprobado, una edición pública saneada, un inventario verificable de archivos, exclusión técnica de `local/` y secretos, responsable de despliegue, política de permisos, respaldo/retorno y aprobación humana. La publicación solo podrá empaquetar la demo estática y no deberá ejecutar el lanzador ni conectarse a servicios locales.
