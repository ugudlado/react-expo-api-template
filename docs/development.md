# template: setup, run and checks

Moved from the old `AGENTS.md` on 2026-12-02. See also [README.md](../README.md).

## Setup and run

Needs Node `24.21.0`, Corepack/pnpm `11.26.0`, and Docker for PostgreSQL.

```sh
corepack enable
pnpm install
cp .env.example .env                    # replace placeholder secrets
cp apps/web/.env.example apps/web/.env  # web requires VITE_API_BASE_URL
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm dev                                # web, mobile, API
```

| Command         | Notes                                                                      |
| --------------- | -------------------------------------------------------------------------- |
| `pnpm dev:mcp`  | Watch mode; stdio clients get no reply (see README). Needs token and API   |
| `pnpm db:down`  | Stop Compose services                                                      |
| `pnpm db:logs`  | Follow PostgreSQL logs                                                     |
| `pnpm db:reset` | Drop, migrate, seed; only a localhost database named `starter` or `*_test` |
| `pnpm build`    | Build apps and packages (mobile: `expo export --platform all`)             |

- Web: `http://localhost:5173`. API: `http://localhost:3000` (`API_PORT`).
- API docs: `/docs` on the API, only when `NODE_ENV=development` (set by the API `dev` script).
- A physical device needs `EXPO_PUBLIC_API_BASE_URL` set to the machine's LAN address.
- Seeded logins: `user@starter.local` and `admin@starter.local`, password `StarterPass123!`.

## Test, lint, typecheck

| Command                 | Runs                                           | Needs                                              |
| ----------------------- | ---------------------------------------------- | -------------------------------------------------- |
| `pnpm lint`             | ESLint in every app and package                |                                                    |
| `pnpm typecheck`        | TypeScript in every app and package            |                                                    |
| `pnpm test`             | Vitest; Jest for mobile                        | See note below                                     |
| `pnpm format:check`     | Prettier check (`pnpm format` writes)          |                                                    |
| `pnpm knip`             | Unused files, exports and dependencies         |                                                    |
| `pnpm check:structure`  | Required files/workspaces, stale paths/names   |                                                    |
| `pnpm test:integration` | API `*.integration.test.ts`                    | Running PostgreSQL, `.env`                         |
| `pnpm test:e2e`         | Web build, then Playwright except `@visual`    | Chromium, running API, seeded database (see below) |
| `pnpm test:visual`      | Web build, then `@visual` screenshots (mocked) | Chromium                                           |

- One workspace: `pnpm --filter @starter/<name> <lint|typecheck|test>`.
- `pnpm test` also picks up the PostgreSQL integration test. It skips itself unless `DATABASE_URL` is in the environment and names a localhost `starter` or `*_test` database.
- Install Chromium: `pnpm --filter @starter/web exec playwright install chromium`.
- Playwright starts Vite on `127.0.0.1:5173` but not the API. For `test:e2e`, the API must allow `WEB_ORIGIN=http://127.0.0.1:5173`. `node --env-file-if-exists=.env scripts/verify-browser.mjs` starts such an API, then runs both Playwright suites; the database must already be migrated and seeded.

## Checks that must pass

| Gate                            | Runs                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm verify:fast`              | `check:structure`, `format:check`, `lint`, `typecheck`, `knip`, `test`                                                                     |
| `pnpm verify`                   | `verify:fast`, `db:up`, `db:migrate`, `db:seed`, `test:integration`, `scripts/verify-browser.mjs`, `build`. Needs Docker, `.env`, Chromium |
| Pre-commit (`.husky/`)          | lint-staged (Prettier, ESLint with zero warnings, related tests on staged files), then `knip`                                              |
| CI (`.github/workflows/ci.yml`) | On push, pull request and manual dispatch: frozen-lockfile install, Chromium install, `pnpm verify`                                        |

`check:structure` fails if source or JSON/YAML under `apps/` or `packages/` contains the word `todo`, `awilix`, `drizzle` or `nx` (any case), or if `.mcp.json` or `CLAUDE.md` exists.
