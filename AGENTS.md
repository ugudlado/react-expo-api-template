# Repository guidance

Use pnpm only. This repository pins Node `24.21.0`, pnpm `11.26.0`, TypeScript `6.0.3`, Turbo `2.10.12`, ESLint and `@eslint/js` `9.39.5`, Prettier `3.9.6`, Knip `6.35.1`, Husky `9.1.7`, and lint-staged `17.5.1`.

Keep the initial workspace to `apps/web`, `apps/mobile`, `apps/api`, `apps/mcp`, `packages/contracts`, and `packages/api-client`. Do not create a shared package until two consumers need a stable ownership boundary.

## Architecture and imports

- `packages/contracts` owns JSON-schema-representable Zod transport contracts. Database row types stay in `apps/api`.
- `packages/api-client` depends on contracts and accepts an injected `fetch`.
- Web, mobile, and MCP call the API through the client. They do not import API routes, services, repositories, or DB modules.
- API routes validate boundary input, authenticate callers, call services, and return contract-shaped responses.
- Scalar development docs derive from Fastify route schemas; do not maintain a separate API spec by hand.
- Services are direct async functions with narrow `Pick<Deps, ...>` dependencies. Repositories are factory functions. Use `makeDeps(db, overrides?)` as the composition root; do not add a container.
- Kysely, SQL, migrations, seeds, and the PostgreSQL connection remain in API repositories and DB setup.

## Data, tests, and checks

- Keep seed scenarios deterministic and idempotent for `development`, `demo`, and `e2e`; inject clocks where stable time matters.
- Use Vitest for contracts, services, repositories, and web. Use Jest/jest-expo for mobile. Use `app.inject()` for API HTTP tests, PGlite for fast DB feedback, Compose PostgreSQL for integration parity, and Playwright for web E2E/visual checks.
- Run the smallest relevant check while editing. Run `pnpm verify` before completion when the changed surface is ready for the full suite.

## README maintenance contract

Humans and agents update `README.md` in the same change when an app/package boundary, runtime flow, auth/data ownership, external service, required command, or major dependency changes. Also update `{{LAST_ARCHITECTURE_REVIEW}}` and the decision log. A test or implementation-only change that alters none of those facts does not need a README change. Keep the architecture diagram synchronized with the actual workspace and remove stale Todo or personal setup text.

<!-- cc-profile:agents:start (generated) -->

## Shared agent rules

Every rule here traces to a real incident. Add rules only with an incident behind them; delete rules that stop firing.

### Memory

- Active multi-step work uses a **scratchpad slot** (agentmemory `memory_slot_*` / REST `/agentmemory/slot*`) keyed by ticket or `<repo>_<branch>` (`[a-z0-9_]`, e.g. `buzz_17`), shared by Cursor, Claude Code and Codex. Keep its Goal / State / Next steps / Key file paths / Dead ends current; in Claude Code the scratchpad mod logs each turn under `## Log`. Never delete a slot or save it to memory yourself: the user reviews it (`/scratchpad` in Claude Code) and saves or discards.
- **Scoping**: `memory_save` does NOT derive the project from cwd — pass `project` explicitly (the repo's directory name, e.g. `paperclip-factory`) for project-specific memory; machine-wide knowledge uses no project plus concept tag `global`. Recall project-first, then global/unfiltered.
- When continuing implementation after a prior agent session, treat recent agentmemory observations for the same project/topic as the default source of truth unless the code has since diverged.

### Orchestration

- The main agent plans, scopes, integrates, and resolves decisions; subagents execute concrete edits. Use the smaller/cheaper model for execution, the strongest model for conflict-laden merges, cross-cutting refactors, and subtle debugging.
- **Route work by task type to the matching skill, not a bespoke per-agent file.** Skills are portable across coding agents (Claude Code, Cursor, Codex); per-harness subagent tool/MCP scoping is not. Use: `explorer` for investigating a bug, tracing code, or read-only impact analysis; `designer` for planning an approach or breaking work into tasks; `developer` for implementing a scoped change from a plan/brief; `code-reviewer` for reviewing a diff; `design-reviewer` for reviewing a design/plan before implementation. (2026-09-15, playr session: Cursor/Codex agent formats can't express tool restriction.)

### Working rules

- When a constraint has ambiguous units or type (length limit, field type, API shape), state the assumption explicitly before building — don't guess.
- Before any destructive or scope-expanding change (removing files from git, changing tracked configs, deleting branches), state the rationale and confirm there isn't a smaller fix.
- For tooling, library versions, or external APIs, verify instead of answering from memory — prefer context7 docs, else web search.
- Before speccing tests, confirm the test tooling actually exists in the project (check package.json / lockfile) — don't assume a library is installed.
- If you notice a security issue outside the task scope, flag it — don't silently fix it.
- When you don't know something, say "I'm not sure about X" and propose how to verify it — never guess an answer.
- Create worktrees under `.worktrees/<name>` inside the repo (gitignored), not an external directory.
- Put repo-related scratch files in `.tmp/` inside the repo (gitignored), not `/tmp`. Doesn't override a harness's own per-session scratchpad.
- This repo is self-sufficient: plugins, skills, MCP servers and these rules are declared here, not in user-global config. Need something new? Add it to this repo (`cc-profile`, `npx skills add`, `.mcp.json`).

### Communication

- Short responses by default; extremely concise when reporting — sacrifice grammar for concision. Conclusions first, reasoning after. Don't sugarcoat technical risks.
- No cheerleading, no filler, no "great question".
- Disagree when you have good reason; state your confidence.
- If something is unclear, ask one focused question — not five.

<!-- cc-profile:agents:end -->

<!-- cc-profile:claude:start (generated) -->

## Claude Code specifics

- **Fable is the architect, not the builder.** When the main session runs Fable (or any Mythos-class model), it plans, designs, reviews, orchestrates, and resolves decisions; it does not write or edit code itself beyond trivial one-line fixes and config nudges. Every implementation, refactor, test-writing, exploration, and mechanical-edit task goes to a subagent (Agent tool): `model: "sonnet"` by default; `model: "opus"` only for judgment-heavy work. Fable verifies the subagent's result (run the checks, read the diff) and commits. (2026-09-02, loop-design session burning Fable tokens; 2026-09-03, narada restructure confirming the split.)
- The harness's file memory (`memory/` + MEMORY.md) is for session-bootstrap pointers only. Full memory content belongs in agentmemory.

<!-- cc-profile:claude:end -->
