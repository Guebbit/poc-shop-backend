---
source: tests/unit/kernel/registry.test.ts
source_sha256: ef3bdf42026309ab6d9db3b3d5213e0a9e1c1b5493d9b1375149422c2b954a64
context_sha256: 6e86ba404c15de79480d9fb60c5c315d92de4e2805d2d7dc154dd0f3ac325c05
generated_at: 2026-12-14T16:33:32.855292+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/registry.test.ts

## Purpose
Unit tests for the boot-time module registry in `@kernel/registry`. They check that `registerModules` calls each module's optional `subscribe`, and that each `resolve*` helper flattens the per-module declarations on `AppModule` into one lookup or array. Several helpers are also tested for refusing duplicate keys.

## Key elements
- **`registerModules` tests**: `subscribe` is called once per module that declares it. A module with no `subscribe` is skipped without throwing.
- **`resolveTranslatables`**: merges modules' `translatables` into one lookup keyed by `entityType`. Returns `{}` when none are declared. Throws an error naming the key (e.g. `"product"`) when two modules declare the same `entityType`.
- **`resolvePersonalDataSections`**: flattens `personalData` into one array in declaration order. `'none'` contributes nothing, and a module with several sections contributes all of them.
- **`resolvePersonalDataMinimisers`**: collects only the `minimise` hooks that are declared, in order, skipping sections and modules without one.
- **`resolvePublicEvents`**: merges `publicEvents` into a lookup keyed by domain event name (e.g. `order.created`). Returns `{}` when none are declared. Throws on a duplicate event name.
- **`resolveSitemapSources`**: merges `sitemapSources` into a lookup keyed by source name. Throws on a duplicate. Via `it.each`, it also rejects names that are not lowercase letters (`blog-posts`, `Notes`, `notes2`, empty, and 33 characters).
- **`resolveStaffReadPurposes`**: merges `staffReadPurposes` into one lookup keyed by audit action. The visible test uses `coreAuditActions.SECURITY_FORBIDDEN` and `SECURITY_UNAUTHORIZED` as keys.
- **Shared fixtures**: `titleRules` and `bodyRules` are strict zod objects used as stub `fieldRules`. Modules are built as inline `AppModule` literals with `jest.fn()` hooks.

The file also imports `resolveLanguageNeutralReads` and `resolveFigures`. Their tests are not covered in the portion of the file shown here.

## Relationships
- **`src/kernel/registry.ts`**: the module under test. It supplies `registerModules`, all the `resolve*` functions and the `AppModule` type.
- **`src/infrastructure/observability/audit.ts`**: supplies `coreAuditActions`, used as real audit-action keys in the `resolveStaffReadPurposes` tests.

## Notes
- The file header says the registry does no duplicate-name, unknown-dependency or cycle check on modules at boot. `AppModule` has no `dependsOn` field, and module dependencies are checked by `.dependency-cruiser.cjs` from each `module.yaml`.
- These tests only cover the flattening and duplicate handling. Whether an entry names a real collection, field or domain event is checked elsewhere, in `tests/cross-cutting/translatable-targets.test.ts` and `tests/cross-cutting/webhook-event-producers.test.ts`.
- Every fixture module sets `personalData`, usually `'none'`. This appears to be a required `AppModule` field.
- The `resolvePublicEvents` doc comment sits above the `resolvePersonalDataMinimisers` block, so the two comments are out of order in the source.
