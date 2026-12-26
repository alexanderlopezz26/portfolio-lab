# Changelog

All notable changes to **PortfolioLab** are documented in this file. Prebuilt portable archives are published under [GitHub Releases](https://github.com/alexanderlopezz26/portfolio-lab/releases).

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
