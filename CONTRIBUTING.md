# Contributing

## Prerequisites

- Node.js 24.22.3. Use the version in `.nvmrc`.
- pnpm 10.34.9 through Corepack.

## Setup

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

The regular local preview is fixed at `http://127.0.0.1:4176/`. Playwright uses port `4173` and must not replace the regular preview.

## Before opening a pull request

```bash
pnpm format:check
pnpm check
pnpm test
pnpm build
pnpm test:e2e
```

Changes without passing checks and relevant browser tests will not be merged.

GitHub-hosted runners use software rendering. Three timing-sensitive WebGL checks are skipped in CI and must be run locally before visual changes are merged.

## Branches and commits

- Branch from `master` and use a `codex/` prefix for agent-created branches.
- Keep pull requests focused on one change.
- Use clear conventional commit messages such as `feat:`, `fix:`, `docs:`, `test:`, or `chore:`.
- Do not commit credentials, generated screenshots, `output/`, `dist/`, or local design notes ignored by `.gitignore`.

## Assets

Every new image, texture, font, audio file, or dataset must include:

- Author and source URL;
- License;
- Modification notes;
- A runtime-local copy only when redistribution is permitted.

Update `THIRD_PARTY_NOTICES.md` and the relevant file under `docs/delivery/` when assets change.

## Pull requests

Include the problem, implementation summary, risks, verification commands, accessibility impact, and rollback approach. For visual changes, describe the tested viewports; screenshots remain local test artifacts and are not committed.
