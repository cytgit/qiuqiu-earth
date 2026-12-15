# Changelog

All notable changes to this project are documented here. The format follows Keep a Changelog and the project uses semantic versioning.

## Unreleased

### Added

- MIT project license and third-party attribution notice.
- CI, dependency security audit, dependency update, release, and repository contribution workflows.
- Security policy, contribution guide, code of conduct, issue forms, pull request template, and code owners.
- Node and package-manager version pinning.
- Prettier formatting checks and repository metadata.

### Changed

- Internal design documents, generated screenshots, and run ledgers are excluded from Git.
- Playwright screenshots are written to ignored `output/playwright/screenshots/` paths.

## 0.3.2 - 2026-12-15

### Added

- Realistic Earth textures, atmospheric scattering, clouds, normal lighting, and night lights.
- Interactive Earth science layers for atmosphere, clouds, currents, rivers and lakes, wind, and city lights.
- 177-country selection with highlighting, Chinese speech, WebGL interaction, and 2D fallback.
- Six staggered low-latitude solar activity regions with independently animated flare bursts.
- 28,000 city-light points placed from real night-light texture coordinates with deterministic natural jitter and subtle breathing animation.

### Verified

- Vitest: 52 tests.
- Playwright: 27 tests.
- Production build and PWA generation pass.
