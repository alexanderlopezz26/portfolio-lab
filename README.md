# PortfolioLab — Engineering Portfolio & Project Intelligence Hub

[![PortfolioLab CI](https://github.com/alexanderlopezz26/portfolio-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderlopezz26/portfolio-lab/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/alexanderlopezz26/portfolio-lab)](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js 24 LTS](https://img.shields.io/badge/Node.js-24%20LTS-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Offline Ready](https://img.shields.io/badge/Mode-100%25%20Offline-0078D6)](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest)

**Idioma / Language:** [Español](README.md) · [English](README.en.md)

**PortfolioLab** es un hub estático 100 % offline y sin dependencias externas (HTML5, CSS3 semántico, JavaScript vanilla, Node.js 24, Python 3 AST y PowerShell 7) para explorar, auditar y comprender el ecosistema completo de **6 productos de ingeniería** (**DocOps QA, DecisionOps, InventoryOps, AutoPack, VisionLine Edge QA y PortfolioLab**). Funciona directamente desde `file://`, en **GitHub Pages** y en paquete portable Windows x64, con **interfaz bilingüe completa (Español / English)** y selector segmentado **Sistema / Claro / Oscuro** con revelado circular.

---

## Capacidades principales

| Módulo | Descripción |
| --- | --- |
| **Catálogo verificable y 6 páginas técnicas (`products/*.html`)** | Cada uno de los 6 productos dispone de su propia página técnica independiente con problema, usuarios objetivo, tabla de módulos clave enlazados al Atlas, matriz de capacidades separada en 7 niveles de evidencia (*Implementado, Automatizado en CI, Probado manualmente, Probado con servicio real, Probado con hardware, Preparado para producción, Experimental*) con evidencia enlazada, arquitectura interactiva, capturas, ADRs y limitaciones honestas. |
| **Project Health Center (`#salud`)** | Panel de salud de los 6 repositorios (rama principal, último commit y antigüedad, CI asociado a su SHA, PRs e issues abiertos, documentación `6/6`, tags y sincronización `main` vs release) alimentado por un manifiesto estático (`demo/ecosystem-health.json` / `.js`) generado por GitHub Actions (`.github/workflows/update-ecosystem-health.yml`), sin tokens ni consultas API desde el navegador, con snapshot JSON descargable e indicador explícito de frescura/antigüedad. |
| **Releases verificables, SBOM y atestación (`#releases`)** | Registro contrastado de versiones, tags, commits resueltos, compatibilidad, tamaño de artefactos, huellas **SHA-256** copiables, verificación HTTP de descarga, **SBOM CycloneDX 1.5** (`demo/sbom.cdx.json`) y estado de procedencia/atestación (`actions/attest-build-provenance` habilitado en `release.yml`). Nunca marca una release como publicada solo porque haya un CI en verde. |
| **Atlas de Arquitectura avanzado (`atlas.html`)** | Generado con análisis estático local sin ejecución (`scripts/build-atlas.py --mode public`) sobre los 6 productos reales sin exponer código fuente, literales, secretos ni rutas absolutas. Permite explorar capas, módulos con enlace profundo (`#project=...&node=...`), responsabilidades, bases de datos, APIs, protocolos, flujo, secuencia y una vista transversal de **Ecosistema compartido**. |
| **Showcase y demostraciones (`#showcase`)** | Video real offline (`assets/demo-walkthrough.webm`), galería real en WebP organizada por funcionalidad con etiquetas explícitas de demo simulada/sintética y visor `<dialog>`, recorrido paso a paso interactivo por producto, comparación de versiones, fichas ADR y 6 archivos de ejemplo sintéticos descargables (`demo/samples/`). |
| **Academia y laboratorio (`#academy`)** | 6 rutas educativas profundas (una por producto real) con explicación algorítmica paso a paso, tablas de comparación de soluciones, 3 simuladores reproducibles (Mochila 0/1 vs Voraz, Matriz de Confusión/Umbral y Croston-SBA vs Promedio móvil), vínculo directo al código real y respaldo/importación JSON (esquema v1). |
| **SEO, privacidad, lanzador y portable** | `sitemap.xml`, `robots.txt`, metadatos Open Graph/canonical, `_headers` (HSTS + CSP `connect-src 'none'`), pruebas automatizadas anti-fugas, lanzador Windows PowerShell 7 (`ABRIR-PORTAFOLIO.cmd` / `INICIAR-TODO.cmd`) y empaquetado portable (`PortfolioLab-portable-x64.zip`). |

---

## Arquitectura

```mermaid
flowchart LR
    GH["6 Repositorios GitHub"] --> CI["GitHub Actions\ncollect-ecosystem-health.mjs"]
    Code["6 Repositorios Locales"] --> AST["Python 3 AST / ESM\nscripts/build-atlas.py"]
    CI --> Static["Manifiestos Estáticos (Offline)\ndemo/ecosystem-health.* · demo/catalog.js"]
    AST --> AtlasData["Atlas Privado/Público\ndemo/atlas-data.js · atlas-summary.js"]
    Static & AtlasData --> Hub["Hub Estático (CSP connect-src none)\nindex.html · products/*.html · atlas.html"]
    Hub <--> Core["Vanilla JS (0 Deps)\napp.js · ecosystem-ui.js · product-page.js · atlas.js · i18n.js · theme.js"]
    Core --> Acad["Academia y Simuladores\nacademy*.js · optimization.js"]
    Launcher["Windows Launcher (PS7)\nABRIR-PORTAFOLIO.cmd · scripts/portfolio.ps1"] --> Hub
```

Consulta la arquitectura en [ARCHITECTURE.md](ARCHITECTURE.md) *(en inglés)*, el mapa offline en [docs/architecture.html](docs/architecture.html), la guía de lanzadores en [docs/launching-projects.md](docs/launching-projects.md) *(en inglés)* y la configuración CI en [docs/ci-cd.md](docs/ci-cd.md) *(en inglés)*.

---

## Uso rápido — Portable u offline

1. Descarga **`PortfolioLab-portable-x64.zip`** desde [GitHub Releases](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest) y extrae la carpeta completa.
2. Abre **`index.html`** directamente en tu navegador para explorar los 6 productos, sus páginas técnicas (`products/*.html`), el Project Health Center, Releases verificables, el Atlas de Arquitectura y la Academia 100 % offline.
3. En Windows con PowerShell 7, haz doble clic en **`ABRIR-PORTAFOLIO.cmd`** para el menú interactivo o **`INICIAR-TODO.cmd`** para lanzar las aplicaciones hermanas del portafolio.

---

## Desarrollo, pruebas y CI

Requiere **Node.js 24 LTS** (sin `npm install`) y **Python 3.11+** para regenerar el Atlas:

```powershell
npm test
npm run health
npm run sbom
npm run atlas:public
pwsh -NoProfile -ExecutionPolicy Bypass -File .\crear_portable_windows.ps1
```

GitHub Actions (`.github/workflows/ci.yml`) valida en `windows-latest`:
1. Que ningún dato privado (`local/`, `.env`, `*.progress.json`) esté rastreado en Git.
2. Sintaxis JavaScript (`node --check`) en todos los módulos, datos y scripts.
3. Suite completa `node --test` (22 pruebas: catálogo de 6 productos con 7 niveles y evidencia enlazada, SBOM CycloneDX 1.5, frescura y verificación de releases, privacidad/SEO/CSP, Atlas AST sin fugas, Academia con oráculo, i18n ES/EN) y pruebas del lanzador PowerShell (`scripts/test-launcher.ps1`).
4. Smoke test responsivo en **Microsoft Edge headless** en escritorio (`1440×1000`) y móvil (`390×844`).
5. **Despliegue y actualización automatizada**: `.github/workflows/deploy-pages.yml` publica el sitio completo en **GitHub Pages** y `.github/workflows/update-ecosystem-health.yml` refresca semanalmente el manifiesto estático de salud y releases verificables.

Consulta [CHANGELOG.md](CHANGELOG.md) *(en inglés)* y [SECURITY.md](SECURITY.md) *(en inglés)*. Licencia [MIT](LICENSE).
