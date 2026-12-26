# PortfolioLab — Offline Engineering Catalog, Architecture Atlas & Interactive Academy

[![PortfolioLab CI](https://github.com/alexanderlopezz26/portfolio-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderlopezz26/portfolio-lab/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/alexanderlopezz26/portfolio-lab)](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js 24 LTS](https://img.shields.io/badge/Node.js-24%20LTS-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Offline Ready](https://img.shields.io/badge/Mode-100%25%20Offline-0078D6)](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest)

**Idioma / Language:** [Español](README.md) · [English](README.en.md)

**PortfolioLab** is a 100% offline, zero-dependency engineering hub (vanilla HTML/CSS/JS plus Node.js 24 and PowerShell 7 utilities) for browsing a software engineering portfolio, exploring an interactive **Architecture Atlas**, practicing scheduling optimization in the **Academy & Lab**, and launching sibling Windows applications with runtime and port checks. It features **full ES / EN internationalization** and **System / Light / Dark** themes.

---

## Key Capabilities

| Module | Description |
| --- | --- |
| **Engineering Catalog & Dossiers** | Offline browsing and search across project dossiers with source digests, local Git revision metadata, and architecture links. |
| **Architecture Atlas (`atlas.html`)** | Interactive component and dependency explorer generated via `scripts/build-atlas.py`, working directly over `file://`. |
| **Academy & Optimization Lab** | Guided study tracks with verifiable exercises, hints, rubrics, interactive greedy vs. exact optimization comparisons (single window, up to 8 cases), and JSON progress backup/restore (schema v1). |
| **Windows Portfolio Launcher** | `ABRIR-PORTAFOLIO.cmd` (interactive menu) and `INICIAR-TODO.cmd` (launches sibling apps in separate windows after checking runtimes and ports without installing dependencies). |
| **Full ES / EN i18n & Themes** | Live language switching (`i18n.js`) and **System / Light / Dark** themes (`theme.js`), verified in desktop (`1440×1000`) and mobile (`390×844`) viewports. |
| **Portable Distribution** | Self-contained `PortfolioLab-portable-x64.zip` ready to extract and open directly via `index.html` in any modern browser. |

---

## Architecture

```mermaid
flowchart LR
    UI["Browser (file://)\nindex.html · atlas.html"] <--> App["Core JS (Zero Deps)\napp.js · i18n.js · theme.js"]
    App --> Acad["Academy & Optimizer\nacademy*.js · optimization.js"]
    App --> Data["Static Catalog & Atlas Data\ndemo/*.js (or private local/)"]
    Launcher["Windows Launcher (PS7)\nABRIR-PORTAFOLIO.cmd · scripts/portfolio.ps1"] --> UI
    Refresh["Node 24 / Python Builders\nscripts/refresh.mjs · scripts/build-atlas.py"] --> Data
```

See [ARCHITECTURE.md](ARCHITECTURE.md), the offline architecture view in [docs/architecture.html](docs/architecture.html), the launcher guide in [docs/launching-projects.md](docs/launching-projects.md), and CI documentation in [docs/ci-cd.md](docs/ci-cd.md).

---

## Quick Start — Portable / Offline

1. Download **`PortfolioLab-portable-x64.zip`** from [GitHub Releases](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest) and extract the folder.
2. Open **`index.html`** directly in your browser to explore the synthetic demo, Architecture Atlas, and Academy 100% offline.
3. On Windows with PowerShell 7, double-click **`ABRIR-PORTAFOLIO.cmd`** for the interactive menu or **`INICIAR-TODO.cmd`** to launch sibling portfolio applications.

---

## Development, Testing & CI

Requires **Node.js 24 LTS** (no `npm install`):

```powershell
node --test
node scripts/refresh.mjs
pwsh -NoProfile -ExecutionPolicy Bypass -File .\crear_portable_windows.ps1
```

GitHub Actions (`.github/workflows/ci.yml`) verifies on `windows-latest`:
1. Private state (`local/`, `.env`, `*.progress.json`) remains untracked and ignored.
2. JavaScript syntax (`node --check`) across all frontend modules and scripts.
3. Complete `node --test` suite plus PowerShell launcher parsing and checks (`scripts/test-launcher.ps1`).
4. Responsive **Microsoft Edge headless** smoke tests on desktop (`1440×1000`) and mobile (`390×844`).
5. **Static HTTPS hosting**: ships a privacy-verified public catalog of all 5 flagship repositories (`demo/catalog.js`), Open Graph/SEO metadata, `robots.txt`, `_headers` for **Cloudflare Pages**, and `.github/workflows/deploy-pages.yml` for automated zero-card **GitHub Pages** deployment.

See [CHANGELOG.md](CHANGELOG.md) and [SECURITY.md](SECURITY.md). Released under the [MIT License](LICENSE).
