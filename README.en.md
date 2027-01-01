# PortfolioLab — Engineering Portfolio & Project Intelligence Hub

[![PortfolioLab CI](https://github.com/alexanderlopezz26/portfolio-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderlopezz26/portfolio-lab/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/alexanderlopezz26/portfolio-lab)](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js 24 LTS](https://img.shields.io/badge/Node.js-24%20LTS-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Offline Ready](https://img.shields.io/badge/Mode-100%25%20Offline-0078D6)](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest)

**Idioma / Language:** [Español](README.md) · [English](README.en.md)

**PortfolioLab** is a 100% offline, zero-dependency engineering portfolio and project intelligence hub (semantic HTML5, CSS3, vanilla JavaScript, Node.js 24, Python 3 AST, and PowerShell 7) showcasing all **6 real engineering products** (**DocOps QA, DecisionOps, InventoryOps, AutoPack, VisionLine Edge QA, and PortfolioLab**). It runs directly over `file://`, on **GitHub Pages**, and as a portable Windows x64 ZIP with **full ES / EN internationalization** and a segmented **System / Light / Dark** theme toggle with circular reveal.

---

## Key Capabilities

| Module | Description |
| --- | --- |
| **Verifiable Catalog & 6 Technical Pages (`products/*.html`)** | Independent technical sheet per product documenting problem, target users, key module table deep-linked into the Atlas, capability matrix separated into 7 evidence tiers (*Implemented, Automated in CI, Manually tested, Tested with real service, Hardware tested, Production ready, Experimental*) with linked evidence URLs, interactive architecture flow, captures, ADRs, and honest limitations. |
| **Project Health Center (`#salud`)** | Repository health panel across all 6 repos (default branch, latest commit and age, CI status tied to its SHA, open PRs and issues, `6/6` documentation completeness, tags, and `main` vs. release sync) backed by a downloadable static manifest (`demo/ecosystem-health.json` / `.js`) updated by GitHub Actions (`.github/workflows/update-ecosystem-health.yml`) with zero browser tokens, zero client API calls, and explicit freshness/staleness indicators. |
| **Verifiable Releases, SBOM & Attestation (`#releases`)** | Cross-checked release records with tag, resolved commit SHA, platform compatibility, artifact sizes, copyable **SHA-256** checksums, HTTP download verification, **CycloneDX 1.5 SBOM** (`demo/sbom.cdx.json`), and provenance/attestation status (`actions/attest-build-provenance` enabled in `release.yml`). Never marks a release published solely from a green CI job. |
| **Advanced Architecture Atlas (`atlas.html`)** | Generated via static AST/ESM analysis without code execution (`scripts/build-atlas.py --mode public`) across all 6 real products with zero source code, literals, secrets, or local paths. Explores layers, deep-linked modules (`#project=...&node=...`), responsibilities, databases, APIs, protocols, control flow, call sequences, and a cross-product **Shared Ecosystem** view. |
| **Showcase & Demo Resources (`#showcase`)** | Real offline walkthrough video (`assets/demo-walkthrough.webm`), feature-organized real WebP captures with explicit simulated/synthetic demo badges and native `<dialog>` lightbox, interactive step-by-step product walkthroughs (no install required), version comparison tables, ADR cards, and 6 downloadable synthetic demo datasets (`demo/samples/`). |
| **Academy & Reproducible Labs (`#academy`)** | 6 in-depth learning routes (one per real product) featuring step-by-step algorithms, solution comparison tables, 3 interactive reproducible simulators (Exact 0/1 vs Greedy Knapsack, Threshold & Confusion Matrix, Croston-SBA vs Moving Average), direct links to real code modules, and schema-v1 JSON progress import/export. |
| **SEO, Privacy, Launcher & Portable ZIP** | `sitemap.xml`, `robots.txt`, Open Graph/canonical metadata, `_headers` (HSTS + strict CSP `connect-src 'none'`), automated privacy-leak guards, Windows PowerShell 7 launcher (`ABRIR-PORTAFOLIO.cmd` / `INICIAR-TODO.cmd`), and verified portable ZIP (`PortfolioLab-portable-x64.zip`). |

---

## Architecture

```mermaid
flowchart LR
    GH["6 GitHub Repositories"] --> CI["GitHub Actions\ncollect-ecosystem-health.mjs"]
    Code["6 Local Repositories"] --> AST["Python 3 AST / ESM\nscripts/build-atlas.py"]
    CI --> Static["Static Offline Manifests\ndemo/ecosystem-health.* · demo/catalog.js"]
    AST --> AtlasData["Privacy-Safe Atlas Data\ndemo/atlas-data.js · atlas-summary.js"]
    Static & AtlasData --> Hub["Static Hub (CSP connect-src none)\nindex.html · products/*.html · atlas.html"]
    Hub <--> Core["Vanilla JS (0 Deps)\napp.js · ecosystem-ui.js · product-page.js · atlas.js · i18n.js · theme.js"]
    Core --> Acad["Academy & Simulators\nacademy*.js · optimization.js"]
    Launcher["Windows Launcher (PS7)\nABRIR-PORTAFOLIO.cmd · scripts/portfolio.ps1"] --> Hub
```

See [ARCHITECTURE.md](ARCHITECTURE.md), the offline architecture view in [docs/architecture.html](docs/architecture.html), the launcher guide in [docs/launching-projects.md](docs/launching-projects.md), and CI documentation in [docs/ci-cd.md](docs/ci-cd.md).

---

## Quick Start — Portable / Offline

1. Download **`PortfolioLab-portable-x64.zip`** from [GitHub Releases](https://github.com/alexanderlopezz26/portfolio-lab/releases/latest) and extract the folder.
2. Open **`index.html`** directly in your browser to explore all 6 products, independent technical sheets (`products/*.html`), the Project Health Center, Verifiable Releases, Architecture Atlas, and Academy 100% offline.
3. On Windows with PowerShell 7, double-click **`ABRIR-PORTAFOLIO.cmd`** for the interactive menu or **`INICIAR-TODO.cmd`** to launch sibling portfolio applications.

---

## Development, Testing & CI

Requires **Node.js 24 LTS** (no `npm install`) and **Python 3.11+** for regenerating the Architecture Atlas:

```powershell
npm test
npm run health
npm run sbom
npm run atlas:public
pwsh -NoProfile -ExecutionPolicy Bypass -File .\crear_portable_windows.ps1
```

GitHub Actions (`.github/workflows/ci.yml`) verifies on `windows-latest`:
1. Private state (`local/`, `.env`, `*.progress.json`) remains untracked and ignored.
2. JavaScript syntax (`node --check`) across all frontend modules, static data bundles, and scripts.
3. Complete `node --test` suite (22 automated tests covering the 6-product catalog with 7 evidence tiers and linked evidence, CycloneDX 1.5 SBOM, health freshness and release classification, privacy/SEO/CSP guards, zero-leak AST Atlas, Academy oracle, and ES/EN i18n) plus PowerShell launcher checks (`scripts/test-launcher.ps1`).
4. Responsive **Microsoft Edge headless** smoke tests on desktop (`1440×1000`) and mobile (`390×844`).
5. **Static HTTPS hosting & scheduled health refresh**: `.github/workflows/deploy-pages.yml` deploys to **GitHub Pages** and `.github/workflows/update-ecosystem-health.yml` refreshes the static repository health & verifiable release manifest weekly without exposing tokens.

See [CHANGELOG.md](CHANGELOG.md) and [SECURITY.md](SECURITY.md). Released under the [MIT License](LICENSE).
