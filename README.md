# {{PROJECT_NAME}}

{{ONE_SENTENCE_PURPOSE}}

| Field                    | Template value               |
| ------------------------ | ---------------------------- |
| Owner                    | {{OWNER}}                    |
| Status                   | {{STATUS}}                   |
| Last architecture review | {{LAST_ARCHITECTURE_REVIEW}} |

## Purpose and context

This is a local-first TypeScript starter for web, mobile, API, PostgreSQL, and optional MCP work. Replace the reference announcements slice when the first real product feature is known.

## Users and problem

- Target users: {{TARGET_USERS}}
- Problem: {{PROBLEM}}
- Current workaround: {{CURRENT_WORKAROUND}}

## Scope and non-goals

- In scope: {{IN_SCOPE}}
- Non-goals: {{NON_GOALS}}
- Constraints: {{CONSTRAINTS}}
- Success criteria: {{SUCCESS_CRITERIA}}

## Quick start

1. Install Node `24.21.0` and enable Corepack.
2. Search and replace `@starter/` with this project's package scope before adding workspace dependencies.
3. Copy `.env.example` to `.env` and replace the placeholder secrets.
4. Run `pnpm install`, then `pnpm db:up`, `pnpm db:migrate`, and `pnpm db:seed`.
5. Start the apps with `pnpm dev`.

## Commands

| Command                                              | Purpose                                                                                                                                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                                           | Start web, mobile, and API development tasks.                                                                                                                                   |
| `pnpm dev:mcp`                                       | Start the optional MCP stdio server.                                                                                                                                            |
| `pnpm verify:fast`                                   | Format, lint, typecheck, Knip, and fast tests.                                                                                                                                  |
| `pnpm verify`                                        | Full local verification. It starts Compose PostgreSQL, runs migration/seed/integration checks, starts the API using `API_PORT` (default 3000), then runs Playwright and builds. |
| `pnpm db:up` / `pnpm db:down`                        | Start or stop local PostgreSQL.                                                                                                                                                 |
| `pnpm db:migrate` / `pnpm db:seed` / `pnpm db:reset` | Run the API database commands.                                                                                                                                                  |

## API documentation

The development API script exposes Scalar at `http://localhost:3000/docs` by default; use the configured `API_PORT` when it is overridden. It is generated from Fastify route schemas and is not enabled outside the development script.

## Environment

`.env.example` supplies local API, web, mobile, and PostgreSQL defaults. Keep `COOKIE_SECURE=false` only with a localhost web origin; the API rejects it for non-local origins. A physical phone cannot reach an API through its own `localhost`; set `EXPO_PUBLIC_API_BASE_URL` to the development machine's LAN address when using Expo Go or a device.

MCP is optional and excluded from `pnpm dev`. To run it, set `MCP_ACCESS_TOKEN` to a current local mobile-login access token and run `pnpm dev:mcp`. It is neither a seed credential nor a reusable token; do not commit it.

## Seeded scenarios

`pnpm db:seed` is deterministic and idempotent. The same local baseline serves development, demo, and E2E coverage:

- User: `user@starter.local` / `StarterPass123!`
- Admin: `admin@starter.local` / `StarterPass123!`
- Announcement: `Welcome` at `2026-01-01T00:00:00.000Z`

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

`packages/contracts` owns transport contracts. `packages/api-client` calls the API through injected `fetch`. Web, mobile, and MCP never import API internals; only the API owns Kysely and PostgreSQL.

## Auth and data flow

Web uses opaque server-side cookie sessions. Mobile uses short-lived access tokens with rotating refresh tokens in SecureStore. Fastify routes validate shared contracts, authenticate and authorize callers, then call direct services. Services use repository factories; repositories map private database rows to contract-shaped models.

## Key decisions and change log

| Date              | Decision     |
| ----------------- | ------------ |
| {{DECISION_DATE}} | {{DECISION}} |

Update this log and `{{LAST_ARCHITECTURE_REVIEW}}` when architecture facts change.

## Troubleshooting

- `pnpm install --frozen-lockfile` requires the committed lockfile; regenerate it only after intentionally changing dependencies.
- If PostgreSQL is unhealthy, run `pnpm db:down` and `pnpm db:up`, then inspect `pnpm db:logs`.
- If `POSTGRES_PORT` is overridden, update the port in `DATABASE_URL` to match.
- If Expo cannot reach the API, use a LAN URL instead of `localhost` and confirm the device and machine share a network.
