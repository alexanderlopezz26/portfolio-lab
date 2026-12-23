# Changelog

All notable changes to **PortfolioLab** are documented in this file. Prebuilt portable archives are published under [GitHub Releases](https://github.com/alexanderlopezz26/portfolio-lab/releases).

## v0.3.1 — 2026-12-23

### Added
- MIT `LICENSE`, `SECURITY.md`, `.gitattributes`, and automated tag-triggered portable release workflow (`.github/workflows/release.yml`).
- Explicit build-time guard in `crear_portable_windows.ps1` preventing internal development documents or `.github` metadata from entering the portable archive.
- Bilingual `README.md` (Spanish) and `README.en.md` (English) with Mermaid architecture diagram and verified offline/CI checks.

## v0.3.0 — 2026-12-23

### Added / Improved
- Full ES / EN internationalization (`i18n.js`), System / Light / Dark theme switching (`theme.js`), interactive Architecture Atlas (`atlas.html` / `scripts/build-atlas.py`), and zero-dependency portable packaging (`crear_portable_windows.ps1`).
