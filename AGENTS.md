# Repository guide

Local-first TypeScript starter: React web, Expo mobile, Fastify API, PostgreSQL and an optional MCP server, in a pnpm + Turborepo workspace. Announcements are a replaceable reference slice. Product purpose, users and non-goals: [PRODUCT.md](PRODUCT.md).

## Architecture

```mermaid
flowchart LR
  K[packages/contracts] --> W[apps/web]
  K --> M[apps/mobile]
  K --> A[apps/api]
  K --> X[apps/mcp]
  K --> C[packages/api-client]
  W --> C
  M --> C
  X --> C
  C -->|HTTP| A
  A -->|Kysely| P[(PostgreSQL)]
  A -.-> N[announcements: replaceable reference slice]
```

Request flow: route (validate against contract schemas, authenticate) → service (authorize, business logic) → repository (Kysely) → PostgreSQL (`users`, `auth_tokens`, `announcements`). Errors are returned as `{ error: { code, message } }`.

### Auth

- Roles are `user` and `admin`. Registration creates a `user`. Announcement routes require authentication; publishing requires `admin`, checked in the service.
- Passwords use argon2id. Session and mobile tokens are opaque random values; only their SHA-256 hashes are stored.
- Web: 7-day server-side session in a signed, HttpOnly, SameSite=Lax cookie (`session`, or `__Host-session` when `COOKIE_SECURE=true`). Web register/login and cookie-authenticated mutations require `Origin` to equal `WEB_ORIGIN`.
- Mobile (`x-client-platform: mobile`): 15-minute bearer access token and 30-day rotating refresh token, kept in SecureStore. Reusing a spent refresh token revokes its token family.
- MCP: stdio server that sends `MCP_ACCESS_TOKEN`, a mobile access token, as a bearer token. It does not refresh it.
- `COOKIE_SECURE=false` is accepted only when `WEB_ORIGIN` is `localhost` or `127.0.0.1`.

## Directory map

| Path                         | Contents                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| `apps/api/src/routes/`       | Fastify routes; `schema.ts` converts Zod to JSON Schema                                                 |
| `apps/api/src/services/`     | Business logic                                                                                          |
| `apps/api/src/`              | `deps.ts` (composition root), `app.ts`, `server.ts`, `config.ts` (env), `docs.ts` (Scalar), `errors.ts` |
| `apps/api/src/auth/`         | Hashing and token primitives                                                                            |
| `apps/api/src/db/`           | Connection, row types, CLI, `migrations/`, `seeds/`                                                     |
| `apps/api/src/repositories/` | Kysely queries                                                                                          |
| `apps/api/test/`             | API tests; `pglite.ts` helper, `postgres.integration.test.ts`                                           |
| `apps/web/`                  | React + Vite app in `src/`; Playwright specs and snapshots in `e2e/`                                    |
| `apps/mobile/`               | Expo Router screens in `app/`, logic in `src/`, Jest tests in `test/`, manual smoke flow `MAESTRO.md`   |
| `apps/mcp/`                  | MCP server (`list_announcements`, `publish_announcement`)                                               |
| `packages/contracts/`        | Zod transport schemas and types                                                                         |
| `packages/api-client/`       | Typed HTTP client                                                                                       |
| `scripts/`                   | `check-structure.mjs`, `verify-browser.mjs`, `lint-staged-tests.mjs`                                    |
| Root                         | `compose.yaml` (PostgreSQL), `turbo.json`, `pnpm-workspace.yaml` (version catalog), `.env.example`      |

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
| `pnpm dev:mcp`  | Not part of `pnpm dev`; needs `MCP_ACCESS_TOKEN` and a running API         |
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

`check:structure` fails if source or JSON/YAML under `apps/` or `packages/` contains the word `todo`, `awilix`, `drizzle` or `nx` (any case), or if `.mcp.json` exists.

## Conventions

### Toolchain and workspace

- Use pnpm only.
- Pinned: Node `24.21.0`, pnpm `11.26.0`, TypeScript `6.0.3`, Turbo `2.10.12`, ESLint and `@eslint/js` `9.39.5`, Prettier `3.9.6`, Knip `6.35.1`, Husky `9.1.7`, lint-staged `17.5.1`.
- The initial workspace is `apps/web`, `apps/mobile`, `apps/api`, `apps/mcp`, `packages/contracts` and `packages/api-client`. Do not create a shared package until two consumers need a stable ownership boundary.

### Architecture and imports

- `packages/contracts` owns JSON-schema-representable Zod transport contracts. Database row types stay in `apps/api`.
- `packages/api-client` depends on contracts and accepts an injected `fetch`.
- Web, mobile and MCP call the API through the client. They do not import API routes, services, repositories or DB modules.
- API routes validate boundary input, authenticate callers, call services and return contract-shaped responses.
- Scalar development docs derive from Fastify route schemas; do not maintain a separate API spec by hand.
- Services are direct async functions with narrow `Pick<Deps, ...>` dependencies. Repositories are factory functions. Use `makeDeps(db, overrides?)` as the composition root; do not add a container.
- Kysely, SQL, migrations, seeds and the PostgreSQL connection stay in API repositories and DB setup.
- ESLint rejects API imports from clients, `kysely` and DB module imports from services, and explicit `any` (root config; mobile has its own).

### Data and tests

- One seed baseline serves `development`, `demo` and `e2e`. Keep it deterministic and idempotent; inject clocks (`deps.clock`) where stable time matters.
- Vitest for contracts, API client, services, repositories, MCP and web. Jest/jest-expo for mobile.
- `app.inject()` for API HTTP tests, PGlite for fast database feedback, Compose PostgreSQL for integration parity, Playwright for web E2E and visual checks.
