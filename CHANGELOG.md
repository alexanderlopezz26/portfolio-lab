# Changelog

All notable changes to **PortfolioLab** are documented in this file. Prebuilt portable archives are published under [GitHub Releases](https://github.com/alexanderlopezz26/portfolio-lab/releases).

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
