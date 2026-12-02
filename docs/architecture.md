# template: architecture

How the template is built: a local-first TypeScript starter (React web, Expo mobile, Fastify API, PostgreSQL, optional MCP server) in a pnpm + Turborepo workspace. Announcements are a replaceable reference slice. Keep this short and current; update it in the PR that changes it. Moved from the old `AGENTS.md` on 2026-12-02.

## Overview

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

## Layers and where code goes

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

### Toolchain and workspace

- Use pnpm only.
- Pinned: Node `24.21.0`, pnpm `11.26.0`, TypeScript `6.0.3`, Turbo `2.10.12`, ESLint and `@eslint/js` `9.39.5`, Prettier `3.9.6`, Knip `6.35.1`, Husky `9.1.7`, lint-staged `17.5.1`.
- The initial workspace is `apps/web`, `apps/mobile`, `apps/api`, `apps/mcp`, `packages/contracts` and `packages/api-client`. Do not create a shared package until two consumers need a stable ownership boundary.

### Imports and layers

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

## Data

PostgreSQL (`compose.yaml`) is the source of truth; Kysely queries live only in `apps/api/src/repositories/`, migrations and seeds in `apps/api/src/db/`. Tables: `users`, `auth_tokens`, `announcements`. One deterministic, idempotent seed baseline serves development, demo and e2e. Row types stay in `apps/api`; transport types live in `packages/contracts`.

## Integrations

None beyond PostgreSQL. The MCP server (`apps/mcp`, stdio) talks to the API through the typed client with a mobile access token. Scalar API docs derive from Fastify route schemas (development only). CI runs on GitHub Actions.

## Decisions

- Local-first: PostgreSQL via Docker Compose, PGlite for fast per-test database feedback, Compose PostgreSQL for integration parity.
- Contracts-first: Zod schemas in one package feed the API, the client, web, mobile and MCP.
- Plain functions and factories with `makeDeps` as the composition root; no DI container.
- Do not create a shared package until two consumers need a stable ownership boundary.
- Opaque tokens stored as SHA-256 hashes; web uses a signed HttpOnly cookie, mobile bearer plus rotating refresh tokens.
- `check:structure` guards the layout and bans stale names (`awilix`, `drizzle`, `nx`, the word `todo`) from source. History: `typescript-app-starter-template.md` is the original implementation plan.
