# Working on template (for agents)

A GitHub template repo: a local-first TypeScript starter with a React + Vite web app, an Expo mobile app, a Fastify API, PostgreSQL (Kysely) and an optional MCP server, in a pnpm + Turborepo workspace. Workspace scope is `@starter/*`; announcements are a replaceable reference slice. [README.md](README.md) is the human guide, including the steps for starting a new project from it.

## Commands

Needs Node 24.21.0, pnpm 11.26.0 (Corepack) and Docker for PostgreSQL. All details in [docs/development.md](docs/development.md).

| What                      | Command                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------- |
| Lint                      | `pnpm lint`                                                                                             |
| Types                     | `pnpm typecheck`                                                                                        |
| Tests                     | `pnpm test` (`pnpm test:integration` needs PostgreSQL; `pnpm test:e2e` needs Chromium and a seeded API) |
| Format, dead code, layout | `pnpm format:check`, `pnpm knip`, `pnpm check:structure`                                                |
| Everything CI runs        | `pnpm verify:fast` (no Docker) or `pnpm verify` (Docker, `.env`, Chromium)                              |
| Build                     | `pnpm build`                                                                                            |
| Dev                       | `pnpm db:up && pnpm db:migrate && pnpm db:seed`, then `pnpm dev` (web :5173, API :3000)                 |

## Read before you change

- **What it is for:** [PRODUCT.md](PRODUCT.md). It is a deliberate fill-in template for projects created from this repo: leave its comments and empty sections as they are here, and fill it in only in a new project made from the template.
- **How it's built (diagram, auth, directory map, import rules):** [docs/architecture.md](docs/architecture.md).
- **Setup, run, test and gate details:** [docs/development.md](docs/development.md).
- **Decisions, upkeep log and known gaps:** [docs/setup-notes.md](docs/setup-notes.md). Original build plan: [typescript-app-starter-template.md](typescript-app-starter-template.md).

## Rules

- **CI exists** (`.github/workflows/ci.yml`: frozen install, Chromium, `pnpm verify`). Pre-commit (Husky) runs lint-staged, related tests and `knip`. Run `pnpm verify:fast` before you push; a PR is green when `pnpm verify` passes.
- Use pnpm only, at the pinned versions. Do not create a shared package until two consumers need a stable boundary.
- Web, mobile and MCP call the API only through `packages/api-client`; routes validate with contract schemas, services hold business logic, repositories own Kysely and SQL. ESLint enforces the import rules; no explicit `any`.
- `check:structure` fails on the words `todo`, `awilix`, `drizzle` or `nx` in source or JSON/YAML under `apps/` and `packages/`, and on a `.mcp.json` or `CLAUDE.md` at the root.
- Keep README, `docs/` and the env examples current when commands or architecture change. Never commit `.env` or real secrets; the seeded password is for local use only.
- Template repo: keep it generic. Nothing runs from the main checkout and there is no deploy.

<!-- shared-rules:start v=2a2a7c56 (synced from Hawkeye skills/project-setup/agent-files/shared-rules.md; edit it there) -->
## Shared rules (every project)

Every repo carries the same copy of this section: how this codebase is documented and changed. Don't edit it here: change the source in Hawkeye (`skills/project-setup/agent-files/shared-rules.md`) and sync it to the repos with `pnpm agent-files`.

### Project docs

Every repo has the same docs, and `AGENTS.md` links them under **Read before you change**:

- `PRODUCT.md`: what the product is, who it's for, what it must and must never do. Product truth; read it before changing behaviour.
- `docs/architecture.md`: how it's built: layers and where code goes, data flow, storage, integrations, and the decisions behind them.
- `docs/setup-notes.md`: decisions about tooling, the upkeep log, known gaps.
- `README.md`: how a person runs it.

When a change alters what one of these says, update it in the same PR. Keep `AGENTS.md` to what an agent needs every session and link the rest. `AGENTS.md` is the repo's only agent instruction file; there is no `CLAUDE.md`.

### Changing the code

- Keep the main checkout on `main` with no uncommitted changes. Do branch work in a worktree inside the repo's own `.tmp/` folder (`git worktree add .tmp/<slug> -b <branch>`; `.tmp/` is git-ignored).
- Commit, push, open or merge a PR only when asked. Run the repo's checks (the Commands above) before calling a PR ready; when the repo has no CI, paste the local results in the PR.
- After a merge, delete the branch locally and on `origin`. When cleaning up, compare a branch's content with `main`: `git branch --merged` misses squash merges.
- Secrets are never printed, logged or committed. Keep `.env*` ignored and an `.env.example` instead.
<!-- shared-rules:end -->
