# PortfolioLab — Catálogo Interactivo de Ingeniería, Atlas de Arquitectura y Academia Offline

[![PortfolioLab CI](https://github.com/alexanderlopezz26/portfolio-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderlopezz26/portfolio-lab/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/alexanderlopezz26/portfolio-lab)](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js 24 LTS](https://img.shields.io/badge/Node.js-24%20LTS-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Offline Ready](https://img.shields.io/badge/Mode-100%25%20Offline-0078D6)](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest)

**Idioma / Language:** [Español](README.md) · [English](README.en.md)

**PortfolioLab** es un hub local 100 % offline sin dependencias externas (HTML, CSS, JavaScript vanilla y scripts de Node.js 24 / PowerShell 7) diseñado para explorar el catálogo de proyectos de ingeniería, recorrer su **Atlas de Arquitectura** interactivo, practicar algoritmos de optimización en la **Academia y laboratorio**, y lanzar aplicaciones hermanas en Windows con detección de puertos y runtimes. Incluye **interfaz bilingüe completa (Español / English)** y temas **Sistema / Claro / Oscuro**.

---

## Capacidades principales

| Módulo | Descripción |
| --- | --- |
| **Catálogo y fichas técnicas** | Navegación y búsqueda offline sobre el catálogo de proyectos con huellas de documentación permanente, estado Git local y enlaces a cada arquitectura. |
| **Atlas de Arquitectura (`atlas.html`)** | Explorador interactivo de componentes y dependencias generado con `scripts/build-atlas.py`, navegable directamente desde `file://`. |
| **Academia y laboratorio** | Rutas de estudio con ejercicios verificables, pistas, rúbricas, comparación interactiva entre selección voraz y exacta (ventana única, hasta 8 casos) y exportación/importación de progreso en JSON (esquema v1). |
| **Lanzador de portafolio Windows** | `ABRIR-PORTAFOLIO.cmd` (menú interactivo) e `INICIAR-TODO.cmd` (lanza las aplicaciones hermanas en ventanas separadas verificando runtimes y puertos sin instalar dependencias). |
| **Interfaz bilingüe (ES / EN) y temas** | Cambio inmediato de idioma (`i18n.js`) y tema **Sistema / Claro / Oscuro** (`theme.js`), verificado en escritorio (1440×1000) y móvil (390×844). |
| **Distribución portable** | Paquete `PortfolioLab-portable-x64.zip` listo para extraer y abrir `index.html` directamente en cualquier navegador moderno. |

---

## Arquitectura

```mermaid
flowchart LR
    UI["Browser (file://)\nindex.html · atlas.html"] <--> App["Core JS (Zero Deps)\napp.js · i18n.js · theme.js"]
    App --> Acad["Academy & Optimizer\nacademy*.js · optimization.js"]
    App --> Data["Static Catalog & Atlas Data\ndemo/*.js (or private local/)"]
    Launcher["Windows Launcher (PS7)\nABRIR-PORTAFOLIO.cmd · scripts/portfolio.ps1"] --> UI
    Refresh["Node 24 / Python Builders\nscripts/refresh.mjs · scripts/build-atlas.py"] --> Data
```

Consulta la arquitectura en [ARCHITECTURE.md](ARCHITECTURE.md), el mapa offline en [docs/architecture.html](docs/architecture.html), la guía de lanzadores en [docs/launching-projects.md](docs/launching-projects.md) y la configuración CI en [docs/ci-cd.md](docs/ci-cd.md).

---

## Uso rápido — Portable u offline

1. Descarga **`PortfolioLab-portable-x64.zip`** desde [GitHub Releases](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest) y extrae la carpeta completa.
2. Abre **`index.html`** en tu navegador para explorar la demo sintética, el Atlas y la Academia 100 % offline.
3. En Windows con PowerShell 7, haz doble clic en **`ABRIR-PORTAFOLIO.cmd`** para el menú interactivo o **`INICIAR-TODO.cmd`** para abrir las aplicaciones del portafolio.

---

## Desarrollo, pruebas y CI

Requiere **Node.js 24 LTS** (sin `npm install`):

```powershell
node --test
node scripts/refresh.mjs
pwsh -NoProfile -ExecutionPolicy Bypass -File .\crear_portable_windows.ps1
```

GitHub Actions (`.github/workflows/ci.yml`) valida en `windows-latest`:
1. Que ningún dato privado (`local/`, `.env`, `*.progress.json`) esté rastreado en Git.
2. Sintaxis JavaScript (`node --check`) en todos los módulos y scripts.
3. Suite completa `node --test`, parseo y pruebas del lanzador PowerShell (`scripts/test-launcher.ps1`).
4. Smoke test responsivo en **Microsoft Edge headless** en escritorio (`1440×1000`) y móvil (`390×844`).
5. **Despliegue estático seguro**: incluye catálogo público verificado de los 5 repositorios reales (`demo/catalog.js`), metadatos Open Graph/SEO, `robots.txt`, `_headers` para **Cloudflare Pages** y `.github/workflows/deploy-pages.yml` para publicación automática en **GitHub Pages** con HTTPS sin tarjeta.

Consulta [CHANGELOG.md](CHANGELOG.md) *(en inglés)* y [SECURITY.md](SECURITY.md) *(en inglés)*. Licencia [MIT](LICENSE).
