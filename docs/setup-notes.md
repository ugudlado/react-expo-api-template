# Setup notes

Decisions about template's tooling and checks, the upkeep log, and gaps that are known but not yet fixed. Newest first.

## 2026-12-02: agent docs

- `AGENTS.md` (repo facts plus the synced shared rules, the only agent instruction file) and this file follow Hawkeye's agent-files standard; `.tmp/` is git-ignored for worktrees.
- The old `AGENTS.md` repo part (architecture, directory map, setup, checks, conventions) moved to `docs/architecture.md` and `docs/development.md`; `AGENTS.md` is now the short rules and links. README links updated.
- `CLAUDE.md` (it only held `@AGENTS.md`) is deleted. `scripts/check-structure.mjs` used to require it, so that check now fails if a `CLAUDE.md` exists instead.
- `PRODUCT.md` is deliberately left as an unfilled template for projects created from this repo, and `AGENTS.md` says so. `check:structure` requires the file to exist.
- `AGENTS.md` is in `.prettierignore`: its shared-rules block is synced verbatim from Hawkeye and must not be reformatted.
- Skills are pinned per repo in `skills-lock.json`; `.agents/skills` and `.claude/skills` links are git-ignored.

## Known gaps (not filled on purpose)

- `PRODUCT.md` has no content by design (see above); the Hawkeye sync will keep reporting it as a template until a real project fills it in.
- `typescript-app-starter-template.md` is a historical implementation plan at the repo root; it is not kept current.
- Not run here: `pnpm verify` (needs Docker, `.env` and Chromium) and the full test suite; only `check:structure` and Prettier were run on this change.
