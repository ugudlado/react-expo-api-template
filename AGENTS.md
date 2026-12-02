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

<!-- prettier-ignore-start -->
<!-- shared-rules:start v=246e2137 (synced from Hawkeye skills/project-setup/agent-files/shared-rules.md; edit it there) -->
## Shared rules (every project)

Every repo carries the same copy of this section, so each one works on its own without user-global instructions. Don't edit it here: change the source in Hawkeye (`skills/project-setup/agent-files/shared-rules.md`) and sync it to the repos with `pnpm agent-files`.

### Memory

- Shared memory is **Basic Memory** (MCP server `basic-memory`, project `memory`), used by Claude Code, Codex, pi and Hermes on every machine, so work can move between agents.
- Before starting, search it for this repo (`bm_search`, then `bm_read` or `bm_context`). Recent sessions from other agents are there.
- Save durable facts, decisions and preferences with `bm_write` into `<repo>/notes/` (the git repo's name; a worktree counts as its repo), or `global/notes/` when they aren't tied to one repo. Read first and update an existing note instead of adding a near-duplicate. Session notes are captured automatically; don't write them by hand.
- Decisions and known gaps about this repo's own setup also go in `docs/setup-notes.md`.

### Project docs

Every repo has the same docs, and `AGENTS.md` links them under **Read before you change**:

- `PRODUCT.md`: what the product is, who it's for, what it must and must never do. Product truth; read it before changing behaviour.
- `docs/architecture.md`: how it's built: layers and where code goes, data flow, storage, integrations, and the decisions behind them.
- `docs/setup-notes.md`: decisions about tooling, the upkeep log, known gaps.
- `README.md`: how a person runs it.

When a change alters what one of these says, update it in the same PR. Keep `AGENTS.md` to what an agent needs every session and link the rest.

### How work is done

- A change that ends in a PR follows the `develop` skill. The development skills (`explorer`, `designer`, `design-reviewer`, `developer`, `code-reviewer`, `qa-tester`, `learner`) live in `ugudlado/agent-skills` (`~/code/agent-skills`); improve them there, not in a copy.
- New projects, setup gaps, security reviews and upkeep (PR triage, green checks, branch cleanup) follow Hawkeye's `skills/project-setup` skill.
- Keep the main checkout on `main` with no uncommitted changes. Do branch work in a worktree inside the repo's own `.tmp/` folder (`git worktree add .tmp/<slug> -b <branch>`; `.tmp/` is git-ignored). Repo scratch files go in `.tmp/` too.
- Commit, push, open or merge a PR only when asked. Run the repo's checks (the Commands above) before calling a PR ready; when the repo has no CI, paste the local results in the PR.
- After a merge, delete the branch locally and on `origin`. When cleaning up, compare a branch's content with `main`: `git branch --merged` misses squash merges.
- The repo is self-sufficient: the rules, plugins and MCP servers it needs are declared in it (`AGENTS.md`, `.claude/settings.json`, `.mcp.json`), not in user-global config. `AGENTS.md` is the one instruction file every agent reads; there is no `CLAUDE.md`.
- Skills are installed per repo with `npx skills` and pinned in `skills-lock.json` (committed); `.agents/skills/` and the `.claude/skills/<name>` links are git-ignored. After cloning, and in each new `.tmp/<slug>` worktree (both folders are git-ignored), restore them with `npx -y skills@1.10.0 install -a claude-code codex -y`. Never install skills globally (`-g`).

### Working rules

- When a constraint is ambiguous (units, types, API shape), state your assumption before building.
- Before a destructive or scope-expanding change (deleting files or branches, changing tracked config), say why and check there isn't a smaller fix.
- Check versions, libraries and external APIs in their docs or on the web, not from memory. Before planning tests, check the test tooling is actually installed.
- Secrets are never printed, logged or committed. Keep `.env*` ignored and an `.env.example` instead.
- Flag a security issue outside the task's scope; don't fix it silently.
- If you don't know, say so and say how you'd find out.
- In a sandbox, `gh` and `git push` can fail with a TLS error (`x509: OSStatus -26276`), and tests that bind a local port fail when port binding is blocked. Re-run those outside the sandbox before calling it a bug.

### Communication

- Short by default, conclusions first. No filler. Don't play down technical risk.
- Disagree when you have a reason, and say how sure you are. When something is unclear, ask one focused question.

### Models

- **Opus drives**: it orchestrates, plans, scopes, integrates and makes the decisions.
- **Fable reviews**: plans before implementation, and code and PRs before merge.
- **Smaller models execute**: Sonnet by default, Haiku for mechanical edits, Opus for judgment-heavy execution (cross-cutting refactors, tricky merges, subtle debugging). The driver checks their result (runs the checks, reads the diff) before committing.
<!-- shared-rules:end -->
<!-- prettier-ignore-end -->
