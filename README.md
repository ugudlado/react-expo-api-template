# React, Expo and API template

A local-first TypeScript starter: React web app, Expo mobile app, Fastify API, PostgreSQL and an optional MCP server, in a pnpm + Turborepo workspace. It includes sign-in and a sample announcements feature. Architecture and conventions are in [docs/architecture.md](docs/architecture.md); agent rules are in [AGENTS.md](AGENTS.md).

## Starting a new project

1. Fill in [PRODUCT.md](PRODUCT.md) first.
2. Rename the `@starter/` package scope across the repo before adding workspace dependencies, then run `pnpm install`.
3. Replace this README's title and description.
4. Replace the sample announcements slice with your first real feature.
5. Keep [AGENTS.md](AGENTS.md), [docs/](docs) and this README current when the architecture or commands change.

## Prerequisites

- Node `24.21.0`
- pnpm `11.26.0`, via Corepack
- Docker with Compose, for PostgreSQL
- For mobile: a device or simulator that can run the Expo app

## Setup

```sh
corepack enable
pnpm install
cp .env.example .env
cp apps/web/.env.example apps/web/.env
pnpm db:up
pnpm db:migrate
pnpm db:seed
```

If `db:migrate` cannot connect, PostgreSQL may still be starting. Wait a few seconds and run it again.

- The root `.env` configures the API, PostgreSQL, MCP and `pnpm dev`. Replace the placeholder secrets before using it beyond local development.
- `apps/web/.env` is required: the web app reads `VITE_API_BASE_URL` from it.
- `apps/mobile/.env` is only needed when you run the mobile app on its own (copy `apps/mobile/.env.example` and set the address).
- Keep `COOKIE_SECURE=false` only with a localhost `WEB_ORIGIN`. The API refuses to start otherwise.
- A physical device cannot reach your machine through `localhost` or `127.0.0.1`. Set `EXPO_PUBLIC_API_BASE_URL` to the machine's LAN address: in the root `.env` for `pnpm dev`, in `apps/mobile/.env` when running mobile on its own.

## Run

```sh
pnpm dev                                # web, mobile and API
pnpm --filter @starter/mobile start     # mobile only
pnpm db:down                            # stop PostgreSQL
```

- Web: `http://localhost:5173`
- API: `http://localhost:3000` (`API_PORT`)
- API docs (Scalar): `http://localhost:3000/docs`, in development only

Seeded logins, both with password `StarterPass123!`:

- User: `user@starter.local`
- Admin (can publish): `admin@starter.local`

### MCP (optional)

The MCP server runs over stdio and is not part of `pnpm dev`. It needs a running API and `MCP_ACCESS_TOKEN`, a mobile access token that expires after 15 minutes. Get one from a mobile sign-in:

```sh
curl -s http://localhost:3000/auth/login \
  -H 'content-type: application/json' \
  -H 'x-client-platform: mobile' \
  -d '{"email":"admin@starter.local","password":"StarterPass123!"}'
```

Put the returned `accessToken` in `.env` as `MCP_ACCESS_TOKEN`. Do not commit it. Then have your MCP client launch this from the repo root:

```sh
node --env-file=.env apps/mcp/node_modules/tsx/dist/cli.mjs apps/mcp/src/index.ts
```

`pnpm dev:mcp` runs the same server in watch mode for editing it. Watch mode treats stdin input as a restart request, so do not point a client at it.

### Troubleshooting

- PostgreSQL is unhealthy: run `pnpm db:down` and `pnpm db:up`, then check `pnpm db:logs`.
- You changed `POSTGRES_PORT`: update the port in `DATABASE_URL` too.
- You changed `API_PORT`: update `API_BASE_URL`, `EXPO_PUBLIC_API_BASE_URL` and `VITE_API_BASE_URL` too.
- Web sign-in fails: open `http://localhost:5173`, not `127.0.0.1`. The origin must match `WEB_ORIGIN`.
- Expo cannot reach the API: use the LAN address and put the device and machine on the same network.
- `pnpm install --frozen-lockfile` fails: update the lockfile only if you changed dependencies on purpose.

## Test

```sh
pnpm test           # unit and API tests; no Docker needed
pnpm verify:fast    # structure, format, lint, typecheck, Knip and tests
```

`pnpm test:integration` needs PostgreSQL running (`pnpm db:up`) and `.env`. Without a `DATABASE_URL` for a local database named `starter` or `*_test`, it skips itself and still reports success.

Browser tests need Chromium once (add `--with-deps` on Linux):

```sh
pnpm --filter @starter/web exec playwright install chromium
```

- `pnpm test:visual` runs on its own; it mocks the API.
- `pnpm test:e2e` does not start an API. It needs a seeded one that allows the origin `http://127.0.0.1:5173`, which the default `pnpm dev` API does not.

To run both browser suites with a suitable API started for you, stop `pnpm dev`, then:

```sh
pnpm db:up
pnpm db:migrate
pnpm db:seed
node --env-file-if-exists=.env scripts/verify-browser.mjs
```

`pnpm verify` is the full check: `verify:fast`, database setup, integration tests, browser tests and builds. It needs `.env`, Docker and Chromium.

For mobile, there is also a [manual smoke flow](apps/mobile/MAESTRO.md).

## Deploy

The template ships no deployment setup. If your project adds one, document it here.
