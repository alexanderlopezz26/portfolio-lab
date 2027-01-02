# Changelog

All notable changes to **PortfolioLab** are documented in this file. Prebuilt portable archives are published under [GitHub Releases](https://github.com/alexanderlopezz26/portfolio-lab/releases).

## v0.5.2 — 2027-01-01

### Fixed & Hardened
- **Complete ES/EN Technical Sheets & Health Center i18n (`i18n.js`, `tests/i18n-theme.test.mjs`)**: added missing English translations and dynamic regex patterns for `products/*.html` titles, release sync badges (`main activo`, `main sincronizado con release`), CI pass badges, relative freshness ages (`hoy`, `hace N días`), filter tags (`Optimización`, `Visión AOI`), and backup guidance.
- **Portable Packaging & Supply Chain Alignment (`crear_portable_windows.ps1`, `.github/workflows/release.yml`, `SECURITY.md`)**: extended required portable payload verification to all 6 `products/*.html` pages, added SHA-256 / SmartScreen guidance to `LEEME-PRIMERO.txt`, expanded SLSA build provenance attestation (`actions/attest-build-provenance@v2`) to cover the portable ZIP, `.sha256` checksum, and `PortfolioLab-sbom.cdx.json`, and updated `SECURITY.md` supported version to `0.5.x`.

## v0.5.1 — 2027-01-01

### Added / Improved
- **7-Tier Verification Matrix & Linked Evidence**: Added the explicit `real_service` (*Tested with real service*) verification level alongside clickable GitHub `evidenceUrl` links for every capability across all 6 products in `demo/catalog.js` and `product-page.js`.
- **CycloneDX 1.5 SBOM & Release Provenance Attestation**: Added zero-dependency `scripts/generate-sbom.mjs`, generated `demo/sbom.cdx.json`, wired SBOM tracking into `scripts/collect-ecosystem-health.mjs`, and upgraded `.github/workflows/release.yml` to attach CycloneDX SBOMs and generate GitHub SLSA build provenance attestations (`actions/attest-build-provenance@v2`).
- **Per-Datum Health Age, CI-SHA Links & Offline Downloads**: Enhanced Project Health Center (`ecosystem-ui.js`) with per-commit and per-CI age badges, clickable CI run links tied to their commit SHA, and direct download buttons for `ecosystem-health.json` and `sbom.cdx.json`.
- **Atlas Module Deep-Linking & Product Page Module Tables**: Embedded per-product key module tables (with responsibilities and connection counts) directly on all 6 `products/*.html` pages, deep-linking to `atlas.html#project=<id>&node=<nodeId>`.
- **Real Offline Walkthrough Video & UX Microinteractions**: Added real browser-recorded `assets/demo-walkthrough.webm` (CSP `media-src 'self' file:`), explicit simulated/synthetic demo labels (`demoBadge`), `IntersectionObserver` scrollspy navigation, empty-filter recovery button, and accessible `.is-copied` clipboard feedback.

## v0.5.0 — 2027-01-01

### Added
- **Verifiable 6-Product Catalog & Independent Technical Pages**: Added `products/docops-qa.html`, `products/decisionops.html`, `products/inventoryops.html`, `products/autopack.html`, `products/visionline-edge-qa.html`, and `products/portfoliolab.html` powered by `product-page.js` and enriched `demo/catalog.js` with explicit 6-tier verification status matrices (`implemented`, `automated`, `manual`, `hardware`, `production_ready`, `experimental`), evidence citations, problem statements, target users, interactive architecture flow SVGs, ADRs, version comparisons, documentation links, and honest limitations.
- **Project Health Center & Verifiable Releases Registry**: Added `scripts/collect-ecosystem-health.mjs`, `.github/workflows/update-ecosystem-health.yml`, `demo/ecosystem-health.json`, `demo/ecosystem-health.js`, and `ecosystem-ui.js` to collect and render verified repository telemetry (branch, latest commit, CI workflow status, open PRs/issues, `6/6` documentation completeness, tags, `main`-vs-release sync, HTTP-verified binary release downloads, copyable SHA-256 digests, and provenance/attestation status) 100% offline with explicit freshness/staleness detection and zero browser API calls or exposed tokens.
- **Advanced Multi-Product Architecture Atlas**: Extended `scripts/build-atlas.py` with `--mode public` generating privacy-safe AST/ESM architecture graphs across all 6 real products (`demo/atlas-data.js` and `demo/atlas-summary.js`), enriched with module responsibilities, databases, APIs, protocols, tools, documentation links, and a new **Shared Ecosystem** (`ecosystem`) view in `atlas.html` / `atlas.js`.
- **Showcase, Real Captures & Downloadable Demo Samples**: Added 16 optimized real WebP product screenshots (`assets/screenshots/*.webp`), native `<dialog>` lightbox viewer, interactive step-by-step product walkthrough players, and 6 synthetic downloadable demo datasets (`demo/samples/`).
- **Deepened Academy & Reproducible Labs**: Expanded `academy-content.js` and `academy.js` to 6 real-project learning routes (one per product) with step-by-step algorithm breakdowns, solution comparison tables, real-code mappings, and two new interactive reproducible calculators (Threshold & Confusion Matrix lab and Croston-SBA vs Moving Average comparator) alongside the exact 0/1 knapsack lab.
- **SEO, Privacy Guards & Automated Verification**: Added `sitemap.xml`, updated `robots.txt`, Open Graph and canonical tags across all pages, `tests/ecosystem.test.mjs` (21 total automated unit tests), updated Edge desktop/mobile smoke checks, portable ZIP guards, and GitHub Pages bundle workflow.

## v0.4.1 — 2026-12-26

### Security
- Added strict URL scheme allow-listing (`https:`, `http:`, `file:`, or relative paths) in `app.js` `link()` helper to block `javascript:` / `data:` / `vbscript:` URIs.
- Added `<meta name="referrer" content="no-referrer">` to `index.html`, hardened `browserData()` serialization escaping (`<`, `>`, `&`, `\u2028`, `\u2029`) in `scripts/catalog.mjs`, and replaced predictable PID temp files in `scripts/build-atlas.py` with `tempfile.mkstemp` + symlink target rejection.
- Added static HTTP security `_headers` (HSTS preload, CSP `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`) for Cloudflare Pages, enforced `rel="noopener noreferrer"` on external links in `app.js`, and added automated privacy checks preventing local paths or internal docs in `demo/` assets.
- Replaced placeholder demo catalog with the curated public catalog of all 5 flagship repositories (`DocOps QA`, `DecisionOps`, `InventoryOps`, `AutoPack`, `VisionLine Edge QA`), added Open Graph / Twitter SEO metadata, `robots.txt`, `Ctrl+K` hint, and `.github/workflows/deploy-pages.yml` for zero-card GitHub Pages hosting.
- Upgraded PortfolioLab to an editorial public engineering showcase: real public Architecture Atlas summaries (`demo/atlas-summary.js`), interactive stack/domain filter pills, portfolio KPI hero strip, per-project highlight badges, and clean public-mode fact cards (removing synthetic/unknown local-audit strings).
- Redesigned appearance controls across `index.html` and `atlas.html` with a 3-state segmented control (System / Light / Dark) and circular `document.startViewTransition()` clip-path reveal, refined file inputs & tactile states, and streamlined mobile navigation into a compact horizontal pill rail (preserving >=44px touch targets).

## v0.4.0 — 2026-12-26

### Performance
- Precomputed normalized ASCII `_searchKey` indexes in `atlas.js` and `app.js` with `120 ms` input debounce and $O(1)$ `Map` system lookup (`systemMap`), removing per-keystroke ICU `.toLocaleLowerCase('es')` scans over thousands of Atlas nodes.

### Added / Improved
- Upgraded command copy buttons to 1-click `navigator.clipboard.writeText` with animated confirmation and range-selection fallback, plus `Ctrl+K` / `Cmd+K` quick search shortcut.
- Cleaned internal tool references from `index.html` and `docs/launching-projects.md`, and synced `package.json` and UI edition to `v0.4.0`.

## v0.3.1 — 2026-12-23

### Added
- MIT `LICENSE`, `SECURITY.md`, `.gitattributes`, and automated tag-triggered portable release workflow (`.github/workflows/release.yml`).
- Explicit build-time guard in `crear_portable_windows.ps1` preventing internal development documents or `.github` metadata from entering the portable archive.
- Bilingual `README.md` (Spanish) and `README.en.md` (English) with Mermaid architecture diagram and verified offline/CI checks.

## v0.3.0 — 2026-12-23

### Added / Improved
- Full ES / EN internationalization (`i18n.js`), System / Light / Dark theme switching (`theme.js`), interactive Architecture Atlas (`atlas.html` / `scripts/build-atlas.py`), and zero-dependency portable packaging (`crear_portable_windows.ps1`).
