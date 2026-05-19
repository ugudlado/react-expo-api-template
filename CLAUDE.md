# Template Project - Claude Instructions

## Project Overview

**Project**: Template Monorepo
**Repository**: Multi-package monorepo with pnpm workspaces
**Demo**: Todo list application with full-stack implementation

## Project Structure

```
apps/
├── server/     - Express.js backend (Node.js/TypeScript/Vitest)
├── ui/         - React frontend (Vite/TypeScript/Zustand)
└── mobile/     - React Native app (Expo/TypeScript/Zustand)

packages/
├── schema/     - Shared schema and types (Drizzle ORM/Zod)
└── components/ - Shared React components library

scripts/
└── init-db.sh  - Database initialization script
```

## Quick Start

```bash
# 1. Initialize database
./scripts/init-db.sh

# 2. Setup environment (copy .env.example in each package)
cp apps/server/.env.example apps/server/.env
cp packages/schema/.env.example packages/schema/.env

# 3. Run migrations
cd packages/schema && pnpm db:migrate

# 4. Start development
pnpm dev           # Server + UI
pnpm dev:mobile    # Mobile app (Expo)
```

## Claude Workflow Commands

| Command                         | Purpose                                     |
| ------------------------------- | ------------------------------------------- |
| `/specify [description]`        | Create Linear ticket, spec, tasks, worktree |
| `/implement [LINEAR-ID]`        | Execute tasks with review gates             |
| `/complete-feature [LINEAR-ID]` | Merge to main, cleanup worktree             |
| `/commit-group`                 | Organize commits logically                  |

## Commands

```bash
pnpm dev              # Start server + UI concurrently
pnpm dev:mobile       # Start Expo mobile app
pnpm build            # Build all packages
pnpm lint             # Lint all packages
pnpm test:unit        # Run unit tests (all packages)
pnpm test:changed     # Run tests for changed packages only (Nx)
```

### Package-Specific

```bash
cd apps/[app-name]        # or cd packages/[package-name]
pnpm dev              # Start development server
pnpm build            # Build for production
pnpm test:unit        # Run unit tests
pnpm type-check       # Type checking
pnpm lint             # Linting
```

### Database

```bash
cd packages/schema
pnpm db:generate --name migration_name   # Generate migration
pnpm db:migrate                          # Run migrations
pnpm db:studio                           # Open Drizzle Studio
```

## Architecture

### Unified API Access Pattern (HL-84)

Both web and mobile apps follow identical structure:

```
apps/{ui,mobile}/
├── services/api.ts          # apiRequest<T>() + ApiError + todoApi methods
├── store/
│   ├── todoStore.ts         # Zustand persist + optimistic updates
│   ├── selectors.ts         # Granular state selectors
│   └── hooks.ts             # Screen hook bundles
└── (types from @todos/schema)
```

**Key Patterns:**

1. **Fetch wrapper**: Centralized error handling, timing, logging
2. **ApiError class**: Structured errors with `statusCode` for classification
3. **Optimistic updates**: Instant UI feedback with rollback on failure
4. **Granular selectors**: Prevent unnecessary re-renders (e.g., `selectTodos`, `selectIsLoading`)

**Platform Differences:**
| Concern | Web | Mobile |
|---------|-----|--------|
| Storage | `localStorage` | `AsyncStorage` |
| Env var | `VITE_API_URL` | `EXPO_PUBLIC_...` |
| Logger | Browser console | RN console with emojis |

### Server (apps/server)

- **Framework**: Express.js with TypeScript
- **DI Container**: Awilix
- **Validation**: Zod schemas from `@todos/schema`
- **Logging**: Colored console logger with request/error middleware
- **Pattern**: Controller → Service → Repository

### UI (apps/ui)

- **Framework**: React 18 with Vite
- **State**: Zustand with persist middleware + granular selectors
- **API**: Fetch-based apiRequest<T>() wrapper (no Axios)
- **Error Handling**: React ErrorBoundary + ApiError class
- **Styling**: Tailwind CSS

### Mobile (apps/mobile)

- **Framework**: Expo SDK 54 with React Native
- **Routing**: Expo Router (file-based)
- **State**: Zustand with AsyncStorage persistence
- **API**: Fetch-based apiRequest<T>() wrapper (same as web)
- **Offline**: Cached data with optimistic updates

### Schema (packages/schema)

- **ORM**: Drizzle ORM with PostgreSQL
- **Validation**: Zod schemas for API contracts
- **Migrations**: Timestamp-prefixed SQL files

## Environment Variables

```bash
# Database
DATABASE_URL=postgresql://template_user:template_pass@localhost:5432/template_dev

# Server
PORT=3001

# UI
VITE_API_URL=http://localhost:3001

# Mobile
EXPO_PUBLIC_API_URL=http://localhost:3001
```

## Testing

```bash
# Recommended: Test only changed packages
pnpm test:changed

# Run specific test file (fastest)
pnpm vitest run --no-coverage [file]

# Watch mode for TDD
pnpm vitest --no-coverage [file]
```

## Logging

All packages include development logging:

- **Server**: Colored terminal output with timestamps, request logging, error middleware
- **UI**: Browser console with CSS styling, API interceptors
- **Mobile**: React Native console with emoji indicators

## Platform-Specific Files

Metro resolves files by platform extension:

- `.web.tsx` - Web only
- `.native.tsx` - iOS/Android only
- `.tsx` - Fallback/shared

### Conditional Native Imports

Never use runtime `require()` for native modules - Metro still bundles them.
Use platform-specific files instead:

```typescript
// BAD - Metro bundles both branches
if (Platform.OS !== "web") {
  const { Something } = require("native-module");
}

// GOOD - Use platform files
// Component.tsx (web fallback)
// Component.native.tsx (native with imports)
```

## Linear Integration

**Team Name**: TEMPLATE_TEAM
**Team ID**: See .pi/project.yaml for configuration
**Project Name**: TEMPLATE_PROJECT  
**Ticket Prefix**: TEMPLATE-

These linear credentials are configured via MCP tools. For custom setups:

- Edit `.claude/settings.json` to enable/disable MCP tools
- Configure `.pi/project.yaml` for Linear settings
  **Team URL**: https://linear.app/[YOUR_ORG]/team/[PREFIX]/all

Use this team and project when creating Linear tickets.

## Important Reminders

1. Use `pnpm` (not npm) for package management
2. Run `pnpm test:changed` during development
3. Check existing patterns before implementing new features
4. API contracts are defined in `packages/schema/src/api/`
5. Reusable components go in `packages/components/`

## Pi Agent Extensions

All pi-subagent extensions work deterministically when invoked:

- `/specify [desc]` - Creates Linear ticket with spec and tasks
- `/implement [ID]` - Executes with review gates
- `/complete-feature [ID]` - Merges to main, cleans up
- `/commit-group` - Organizes commits logically
- `/todo [command]` - Manages todo list
- `/remember [fact]` - Stores facts for persistence

## Known Issues

See `TROUBLESHOOTING.md` for common issues and solutions.
