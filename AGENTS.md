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
