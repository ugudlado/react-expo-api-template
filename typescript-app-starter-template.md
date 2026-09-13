# TypeScript App Starter Template: Implementation Plan

## Goal and assumptions

Rebuild this repository as a clean, local-first TypeScript monorepo for web,
mobile, API, PostgreSQL, and optional MCP work. The result is a reusable
starter with one small vertical reference feature. It now records the
implemented reusable-template baseline.

Assumptions to resolve at implementation time:

- Runtime pins are exact: Node `24.21.0` LTS and pnpm `11.26.0`. Record both in
  `package.json` (`engines` and `packageManager`) and `.node-version`.
- Library versions are selected from current compatible releases and recorded
  in `pnpm-lock.yaml`; do not guess or mix incompatible major versions.
- All pnpm workspace settings, package extensions, and overrides belong in
  `pnpm-workspace.yaml`, not scattered package manifests.
- PostgreSQL is the local source of truth. PGlite is a fast per-test substitute
  for repository/migration feedback; Docker Compose PostgreSQL remains the
  integration parity gate.
- The repository's existing application code is disposable starter code. Any
  unrelated uncommitted user work remains untouched in the current checkout.
  Create the rebuild worktree from `HEAD` at `.worktrees/starter-rebuild`; if
  needed before the branch adds tracked `.worktrees/` and `.tmp/` ignores, use
  `.git/info/exclude` temporarily.
- Re-run read-only version and peer checks before intentional dependency
  changes.
  Keep the compatible baseline below locked in manifests and
  `pnpm-lock.yaml`; do not jump a major without compatibility evidence.

The current plan review verdict was `needs_work`: it prescribed Awilix and
speculative structure, and mixed mobile testing into Vitest. This revision
removes those findings.

## Target workspace

The initial workspace contains only these projects:

```text
apps/
  web/
  mobile/
  api/
  mcp/
packages/
  contracts/
  api-client/
```

Web and mobile components live inside their respective apps. Do not create
shared config, test-utils, UI, domain, application, infrastructure, or generic
utility packages at the start. Add a shared package only after two real
consumers justify it and the ownership boundary is clear.

Use a small pnpm workspace catalog only for genuinely shared development tools
such as TypeScript, lint, format, and test versions. Keep Expo-managed and
app-specific runtime families local. Generate mobile explicitly from
`default@sdk-57`, then run `pnpm expo install --fix` and `pnpm expo-doctor`; do
not hand-align React Native packages. Web React may use its own compatible
version; do not force web and mobile React into one catalog.

The stack is TypeScript strict mode, pnpm workspaces, Turborepo, React/Vite,
the `react-router` package, TanStack Query, React Hook Form, Tailwind
CSS 4 using `@tailwindcss/vite`, Expo Router, Fastify, Kysely, the `pg`
PostgreSQL driver, Zod 4, Vitest, Jest with `jest-expo`, React Testing
Library, React Native Testing Library, Playwright, `@fastify/swagger`,
`@scalar/fastify-api-reference`, ESLint flat
config, Prettier, Knip, Husky, and lint-staged. Use
Tailwind's Vite plugin directly; do not add an unnecessary PostCSS or
autoprefixer setup. Keep Expo-supported ESLint flat config and run Prettier
separately; do not add Biome or `eslint-plugin-prettier`.

Replace existing Express, Drizzle, Awilix, Nx, Todo, and Zustand-specific
starter code with Fastify, Kysely, Turborepo, and the announcements slice below.
Do not add Zustand unless a real client-only state need appears.

### Verified baseline (2026-09-13)

| Area        | Baseline                                                                                                                                       |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime     | Node 24.21.0 LTS; pnpm 11.26.0                                                                                                                 |
| TypeScript  | 6.0.3 (intentional Expo-compatible hold; npm latest 7.0.2 waits for Expo/Metro/Jest/expo-doctor compatibility)                                 |
| Mobile      | Expo SDK 57 / `expo` 57.0.22; RN and React come from `pnpm expo install --fix` (SDK 57 baseline: RN 0.86, React 19.2.3)                        |
| Lint        | ESLint and `@eslint/js` 9.39.5                                                                                                                 |
| API/data    | Fastify 5.12.4; `@fastify/swagger` 9.8.1; `@scalar/fastify-api-reference` 1.67.0; Kysely 0.29.5; Zod 4.5.4; `@electric-sql/pglite` 0.5.8; `pg` |
| Web/tooling | Vite 8.3.0; Vitest 5.0.0; Turborepo 2.10.12; React Router 8.3.1; TanStack Query 5.102.8; React Hook Form 7.88.0                                |
| E2E/MCP     | Playwright 1.63.0; `@modelcontextprotocol/server` 2.0.0                                                                                        |

Exact patches go in manifests and the lockfile. Re-check version/peer
compatibility before implementation.

Deliberate dependency reductions: Kysely 0.29's built-in `PGliteDialect`
means add only `@electric-sql/pglite` (never `kysely-pglite`); Fastify
`app.inject()` means no Supertest; direct dependencies and plain fakes mean no
Awilix or `vitest-mock-extended`; TanStack Query plus React/local state means
no Zustand or AsyncStorage initially; SecureStore remains for credentials.
Use `pg` as the one production PostgreSQL driver; do not add a duplicate
`postgres` driver. Native fetch means no Axios. Use Node `node:crypto`
`randomUUID`/`randomBytes` for opaque tokens, with no uuid/JWT dependencies;
retain an Argon2id package for password hashing, and use Node `--env-file` plus
Zod env parsing instead of dotenv. Fastify already supplies Pino logging. Skip
direct esbuild, bufferutil, `@vitest/ui`, `@vitest/browser`, and coverage
packages until a measured need or coverage target exists. Use Node 24's stable
TypeScript stripping for simple Node scripts; add `tsx` only if a required
tool/config needs full transforms.

## Reference feature: announcements

Use `announcements` as the deliberately tiny replaceable feature:

- authenticated users can query seeded announcements;
- admins can publish one announcement;
- seeded accounts include one user and one admin, with deterministic IDs and
  scenarios for development, demo, and E2E;
- the slice crosses migrations, repositories, services, auth/roles, Fastify
  routes, shared contracts, typed client, web, mobile, and MCP;
- MCP exposes one read/query tool and one publish/command tool through the same
  API capabilities.

This proves the required seams without carrying Todo terminology or task-app
behavior into the template. Keep the feature small and mark its replacement
point in the README.

## API architecture and composition seam

The API starts with only folders/files demanded by this slice:

```text
apps/api/src/
  routes/                 # Fastify route registration and boundary schemas
  services/               # business rules and authorization decisions
  repositories/           # Kysely queries and row-to-model mapping
  auth/                   # auth port, local adapter, session/token logic
  db/migrations/
  db/seeds/
  middleware/             # only middleware actually used
  app.ts                  # buildApp({ deps })
  server.ts               # process entry point
```

Add controllers only where a route's transport mapping becomes clearer with
one; add no `providers`, `jobs`, `state-machines`, `events`, or `shared`
directories speculatively.

Use direct functions, with no Awilix and no class/interface dependency lattice.
Services are exported async functions whose first argument is a narrow
`Pick<Deps, ...>`:

```ts
const makeAnnouncementRepository = (db: Kysely<Db>) => ({ ... });
export const listAnnouncements = async (deps: Pick<Deps, "announcements" | "clock">, input: Input) => { ... };
const makeDeps = (db: Kysely<Db>, overrides?: Partial<Deps>): Deps => ({ ... });
const buildApp = ({ deps }: { deps: Deps }) => { /* Fastify */ };
```

`makeDeps(db, overrides?)` is the one explicit composition root. Services
are direct exported async functions with narrow `Pick<Deps, ...>` arguments.
Repositories are factory functions such as `makeAnnouncementRepository(db)`.
Kysely imports, SQL, table types,
and the database connection stay in repositories and DB setup. Routes validate
at the HTTP boundary, obtain authenticated context, call services, and return
contract-shaped responses. Web/mobile/MCP cannot import API internals.

Use shared JSON-schema-representable Zod 4 request/response schemas from
`packages/contracts`. Convert them with `z.toJSONSchema` using target draft-07
and `io: "input"` for Fastify route schemas; use Fastify route generics from
`z.input`/`z.output` and explicit response JSON schemas. Reject or avoid Zod
transforms/types that cannot round-trip at this boundary. Do not add
`@fastify/type-provider-zod`. In the API development script only, generate
OpenAPI from these Fastify route schemas with `@fastify/swagger` and expose
Scalar at `/docs` with `@scalar/fastify-api-reference`; do not enable this
route in production. Never expose database row types. Build HTTP tests with
`app.inject()`. The typed API client accepts an injected `fetch`, and its tests
use a small plain fake fetch instead of global fetch spies or a mock library.

## Database, seeds, and auth

Use Kysely migrations against PostgreSQL in Docker Compose. Provide local-only
commands for start, stop, migrate, seed, and reset. `db:reset` must refuse
unknown or non-local/test targets. Use constraints and transactions where the
announcement write needs them.

The seed runner is deterministic and idempotent, with explicit
`development`, `demo`, and `e2e` scenarios. Scenario builders and an injected
clock provide stable IDs, timestamps, and assertions. Document seeded login
accounts. Re-running a scenario must not duplicate records.

Keep auth minimal and behind a small auth port only because a future Supabase
adapter is an explicit goal. Do not wrap the port in a container.

- Local email/password uses Argon2id password hashes and roles `user` and
  `admin`.
- Web uses opaque server-side sessions in `__Host-` Secure HttpOnly
  SameSite cookies, with CSRF and Origin protection, expiry, logout, and
  server-side role checks.
- Mobile uses short-lived access tokens plus rotating refresh tokens. Store
  credentials in `expo-secure-store`; persist hashed refresh-token state on the
  server and handle revocation and refresh-token reuse.
- Every protected API operation authorizes the caller; hiding a route is not
  authorization.

## Clients and apps

The web app uses React/Vite, React Router, TanStack Query, React Hook Form,
and Tailwind CSS 4. It includes login/registration, protected and
admin announcement screens, session/profile state, and loading, empty, error,
unauthorized, and not-found states. Use accessible forms and responsive
navigation. The browser calls the API and never accesses PostgreSQL directly.

The mobile app uses the current compatible `create-expo-app`/Expo Router
package set, resolved with `pnpm expo install` and pinned in the lockfile.
It includes login/registration, protected and admin announcement screens,
session/profile state, loading, empty, error, unauthorized, and offline states.
Use TanStack Query, the typed API client, and SecureStore. Do not share rendered
web/mobile components. Configure API base URLs for simulators, emulators,
Expo Go where compatible, and a LAN device; document that a phone's
`localhost` is the phone itself.

The optional MCP app is a local stdio server using
`@modelcontextprotocol/server` v2, `serveStdio`, and `packages/api-client`.
Do not use the legacy monolithic `@modelcontextprotocol/sdk`. Log diagnostics
only to stderr because stdout is the protocol stream. It must be removable
without affecting the API, web, or mobile apps. Do not add HTTP transport
unless a concrete deployment need appears.

The default `pnpm dev` task starts web, mobile, and API only. Start MCP
separately with `pnpm dev:mcp` after setting `MCP_ACCESS_TOKEN` to a current
local mobile-login access token; it is not seeded or reusable.

## README and maintenance contract

Foundation includes a root `README.md` with visible placeholders that a human
or agent can fill without searching the code:

```text
{{PROJECT_NAME}}
{{ONE_SENTENCE_PURPOSE}}
{{OWNER}}
{{STATUS}}
{{TARGET_USERS}}
{{PROBLEM}}
{{CURRENT_WORKAROUND}}
{{SUCCESS_CRITERIA}}
{{IN_SCOPE}}
{{NON_GOALS}}
{{CONSTRAINTS}}
{{LAST_ARCHITECTURE_REVIEW}}
```

Sections are purpose/context, users/problem, scope/non-goals,
constraints/success, quick start/commands/env, seeded scenarios, architecture,
auth/data flow, key decisions/change log, and troubleshooting. Include this
compact diagram and keep it synchronized with the actual workspace:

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

The `AGENTS.md` maintenance contract says agents update README in the
same change when an app/package boundary, runtime flow, auth/data ownership,
external service, required command, or major dependency changes. They also
update `LAST_ARCHITECTURE_REVIEW` and the decision log. A test or
implementation-only change that alters none of those facts need not touch the
README. Remove stale Todo or personal setup text.

## Testing and tooling

Testing is split by runtime:

- Vitest covers pure contracts and services.
- PGlite runs per-test repository/migration checks for fast feedback.
- A real Docker Compose PostgreSQL integration gate covers transactions,
  locking/concurrency, and migration parity. Do not add Testcontainers.
- Web uses Vitest plus React Testing Library, with a fresh QueryClient per
  test.
- Mobile uses Jest, `jest-expo`, and React Native Testing Library; do not use
  Vitest for mobile.
- Playwright covers controlled web E2E and screenshots. Fix time, data, and
  animations for visual tests and cover mobile/tablet/desktop viewports.
- Maestro remains documented/manual smoke coverage and is not precommit.
- Prefer plain fakes and injected clocks/fetches over mock libraries and global
  spies.

Root Turbo scripts must define:

```text
format:check
lint
typecheck
test
test:integration
test:e2e
test:visual
build
verify:fast
verify
```

`verify:fast` runs formatting, lint, typecheck, Knip, and fast unit/contract
checks. `verify` additionally starts or checks Compose PostgreSQL, applies
migrations and seeds, runs repository/integration tests, Playwright E2E and
visual tests, and builds all apps. Use Turbo task dependencies and caching;
remove custom Nx and concurrently orchestration. Commit the lockfile and use
`pnpm install --frozen-lockfile` in CI.

Husky precommit calls lint-staged. For staged TypeScript files it runs
Prettier, ESLint with safe fixes and zero warnings, and related Vitest tests
with `--run` where applicable; mobile runs Jest `--findRelatedTests`. Run Knip
once per commit. Do not run Compose PostgreSQL, Playwright, Expo builds, or
device tests in precommit.

Configure restricted imports so web/mobile cannot import API internals,
services cannot import Kysely/DB modules, and MCP cannot import repositories or
DB modules. Add `AGENTS.md` as the canonical root guidance (pnpm only,
boundaries, contracts, tests, seed scenarios, smallest relevant checks, and
`pnpm verify` before completion). Make `CLAUDE.md` a symlink to it, with a
Windows copy fallback only when symlinks are unavailable, and verify the link
in a repository-structure check.

## Ordered implementation phases

1. **Safeguard and cleanup.** Leave unrelated uncommitted changes untouched in
   the current checkout. Create the rebuild worktree from `HEAD` at
   `.worktrees/starter-rebuild`; if needed before the branch added tracked
   `.worktrees/` and `.tmp/` ignores, use `.git/info/exclude` temporarily. In
   the implementation turn, remove Todo names/code, Express, Drizzle, Awilix,
   Nx, obsolete packages/configs, stale repo-local skills tied to the old
   stack, and personal/non-template `.mcp.json` entries. Cleanup is complete.
   Ownership: root gitignore/worktree and the files being
   removed; validation: clean diff review and no old-stack imports.
2. **Foundation and tooling.** Pin Node/pnpm, create the minimal workspace,
   pnpm workspace settings/overrides, Turbo tasks, strict TypeScript, lint/
   format/Knip/Husky/lint-staged, Compose, env example, root README with all
   visible placeholders/sections/diagram, and AGENTS/CLAUDE guidance including
   the README maintenance contract. Ownership: root manifests/config,
   `turbo.json`, Compose, README, and agent docs. Validation: frozen install,
   `verify:fast`, and structure checks.
3. **Contracts, API, DB, auth, and announcements.** Build Zod contracts,
   Kysely migrations/seeds, local auth port/adapter, session/token security,
   repositories, services, composition root, Fastify routes, and announcement
   query/publish behavior. Ownership: `packages/contracts`, `apps/api`.
   Validation: Vitest services/contracts, PGlite repository checks, `app.inject()`
   route tests, and Compose integration tests including migration parity and
   role/auth scenarios.
4. **Typed client and web.** Implement the injected-fetch client and React/Vite
   screens using the contracts and API. Ownership: `packages/api-client`,
   `apps/web`. Validation: client tests, web Vitest/RTL with fresh QueryClient,
   and Playwright E2E/screenshot coverage.
5. **Mobile.** Generate from `default@sdk-57`, run `pnpm expo install --fix`
   and `pnpm expo-doctor`, then pin the resulting Expo package set. Implement
   auth/session storage, announcement query/publish screens, and offline/error
   states.
   Ownership: `apps/mobile`. Validation: Jest/jest-expo/RNTL/router tests and
   documented Maestro manual smoke flow.
6. **MCP, full verification, and docs.** Add the optional stdio server and
   typed client tools, then finish README commands, seeded credentials,
   troubleshooting, LAN Expo notes, and symlink behavior. Ownership:
   `apps/mcp` and root docs. Validation: MCP query/command contract and auth
   checks, then `pnpm verify` from a clean checkout.

Keep phase file ownership disjoint where practical. Changes to root manifests,
Turbo tasks, workspace config, and docs are shared-file boundaries and must be
sequenced through the foundation owner before app work.

## Acceptance criteria

The implementation is complete when a clean checkout can:

1. install with Node `24.21.0` and pnpm `11.26.0` using a frozen lockfile;
2. show exactly the four apps and two initial packages, with no speculative
   shared package or old-stack/Todo/Awilix code;
3. start Compose PostgreSQL, migrate, seed each deterministic scenario, and
   safely reject an unrecognized reset target;
4. register/login/logout a user, enforce user/admin roles, and satisfy the
   stated cookie, CSRF/Origin, access-token, refresh-token hashing,
   revocation, and reuse rules;
5. let an authenticated user read seeded announcements and an admin publish
   one through web, mobile, and MCP query/command paths;
6. validate all route inputs/outputs with shared Zod 4 contracts and keep
   database types private to the API;
7. pass Vitest, PGlite, Compose PostgreSQL integration, web RTL, mobile Jest,
   Playwright E2E/visual, MCP, typecheck, lint, Knip, and builds through
   `pnpm verify`;
8. provide precommit related tests, one Knip run per commit, README setup and
   troubleshooting, and the AGENTS/CLAUDE canonical-link behavior;
9. expose all required README placeholders, sections, and a Mermaid diagram
   matching the four-app/two-package workspace, with no stale Todo or personal
   setup text, and maintain it under the AGENTS.md contract.

Non-goals are production deployment, a full Supabase adapter, automated
physical-device E2E, a general design system, speculative shared packages,
and HTTP MCP transport without a deployment requirement.
