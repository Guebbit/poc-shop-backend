---
source: tests/unit/kernel/permissions.test.ts
source_sha256: e8f5ee3ea31043f55481d6eff2d20d4d52ab8b537d7e8e3194f1fb8b8febd9d2
context_sha256: b777b16569f6cabc97be9ac869116806a2415afc55a50085efe7fd9f6d92170b
generated_at: 2026-12-14T16:33:24.836289+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/permissions.test.ts

## Purpose
Unit tests for `@kernel/permissions`. They check that the Zod schemas for the shared authorization YAML files reject malformed input with clear errors. They also check invariants of the real, already-loaded rules, sets, preset roles and audience roles, and the behavior of the model-version fingerprint and the audience and caller-scope helpers.

## Key elements
- **`validKeysDocument` / `validAudience`**: minimal valid fixtures. Each negative test breaks exactly one field of them.
- **`describe('keysDocumentSchema')`**: accepts a well-formed document. Refuses an action outside the declared vocabulary, an `implies` entry naming an undeclared action, a rule with no scope, an unknown `stepUp` tier, and non-object `conditions`.
- **`describe('rolesDocumentSchema')`**: accepts a well-formed document. Refuses an unknown audience name, a role with no `sets`, and an audience block missing one of the three computed roles.
- **`describe('the real shared authorization files')`**:
  - The rules, sets and preset roles are non-empty after import-time parsing.
  - `admin` holds every tenant rule by name, except those the `customer` audience already grants.
  - No staff role lists a rule that an audience grants.
  - `admin` stays `unrestricted` even when `verified` is false.
  - `admin` holds no platform-scope rule.
- **`describe('permissionModelVersion')`**: the fingerprint changes when a rule is swapped or added or removed. It ignores reordering. It returns a non-negative integer.
- **`describe('role management')`**: no preset role has a `level` property.
- **`describe('audience roles')`**:
  - `audienceOf` returns `guest`, `unverified` or `customer` from the session and its `verified` flag.
  - `isAudienceName` tells audiences apart from stored staff roles.
  - Customers lack `create:Note`, while `editor` has it.
  - The customer audience includes every set whose name ends in `Own`, `Shopping` or `Storefront`.
  - The file is cut off in the middle of a test about the `unverified` audience.

## Relationships
- **`src/kernel/permissions.ts`** (imported as `@kernel/permissions`): the module under test. The tests use its schemas (`keysDocumentSchema`, `rolesDocumentSchema`), data (`PERMISSION_RULES`, `PERMISSION_SETS`, `PRESET_ROLES`, `AUDIENCE_ROLES`, `AUDIENCE_NAMES`) and helpers (`audienceOf`, `isAudienceName`, `callerInScope`, `permissionModelVersion`). The imports `staffRoleWithheld`, `SYSTEM_ACTOR`, `isSystemActor` and `systemCallerContext` are likely used in the part of the file that is cut off.
- **`tests/support/callers.ts`** (imported as `@tests/callers`): provides `callerAs(name)` and `asRole(name)` to build caller contexts for roles and audiences. These are used to check `unrestricted` and `permissions`.

## Notes
- The shared YAML files are parsed with Zod when `@kernel/permissions` is imported. A malformed file therefore makes this whole test file fail to load, rather than fail one test. The "parsed without throwing" test only asserts the result is non-empty.
- There is no wildcard scope. `admin` is unrestricted only because it lists every tenant set by name, and the test guards against a new set being forgotten.
- Staff roles must not repeat audience rules, because the audience is unioned into every caller. Listing a rule in both places could drift.
- Permission rule ids have the form `action:Subject` (for example `read:Note`).
