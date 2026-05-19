# Phased Dependency Upgrade (TPL-1) - Final Release

## Overview

This release completes the phased dependency upgrade across the entire monorepo using a risk-batched, sequential approach. Each major framework upgrade was preceded by compatible tooling updates to ensure smooth migration paths.

## Upgrade Strategy

The upgrade followed strict blast-radius ascending order:

### Phase 0-2: Safe Tooling Upgrades

- @testing-library/react ^16.3 (Phase 0)
- ESLint downgraded to stable 8.x (Phase 1)
- jest-dom patch update (Phase 2)

### Phase 3-4: Database ORM Alignment

- drizzle-orm aligned across all packages to v0.39.3
- zod, postgres upgraded for security and stability
- Schema package now aligns with server dependencies

### Phase 5: ESLint 9 Breaking Change

- Flat config format migration completed
- ES modules support added (well-timed after ESLint 8 downgrade)

### Phase 6-7: Frontend Framework Upgrades

- Vite v6 with Node.js 22+ requirement
- React/ReactDOM upgraded to v19 with SSR improvements

### Phase 8-9: Backend and CSS Frameworks

- Express 5 with TypeScript DX improvements
- Tailwind 4 with Ruby API and JIT compiler updates

### Phase 10: Granular Cleanup

- Zustand, PostCSS, autoprefixer version harmonization

## Gates Verification

All phases passed the following gates:

- ✅ `pnpm -r check`: All type checks pass across all apps
- ✅ Build verification: Server and UI build successfully
- ✅ Type checking gates: No breaking changes detected

## Rollback Plan

Each phase was committed separately, making rollback straightforward:

```bash
git revert HEAD~1  # Undo last phase
# or use the specific phase commit from the feature branch
```

## Pre-existing Issues

The following issue exists but is **not** part of TPL-1 scope:

### packages/components Build Issue

`packages/components` has a pre-existing build failure due to missing `index.html` entry point. This was identified during HL-84 and tracked separately. It requires creating the component app structure which is outside the TPL-1 upgrade scope.

## Migration Notes

### Node.js Version

Vite v6 requires Node.js 22+. Ensure:

```bash
node --version
# Should be 22.x or higher
```

### TypeScript Compatibility

All TypeScript types have been updated and verified. No manual intervention required.

### Testing Library Migrations

The @testing-library/react migration from v14 to v16 includes:

- React 18+ compatibility updates
- Better async component handling
- Improved query utilities

No breaking changes to existing test code expected.

## Next Steps

1. Review commit diff at https://github.com/[org]/template/compare/main...feature_TPL-1
2. Create PR from feature/TPL-1 branch to main
3. Add reviewers from team
4. Merge once CI passes
5. Deploy and monitor for any runtime issues

## References

- Feature spec: `spec/changes/TPL-1/spec.md`
- Design doc: `spec/changes/TPL-1/design.md`
- Progress tracking: `spec/changes/TPL-1/state.yaml`
