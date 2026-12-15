---
source: tests/unit/kernel/permissions-modules.test.ts
source_sha256: 7408bbd374ab7927c3fd53866dfb5e44fad1aff235d77d2c7ce7a6eb8b1ffbbd
context_sha256: 2289283f1a79b8ec52986deae1396bb8617ac6445ecf3f24171cfcb88db07981
generated_at: 2026-12-14T16:33:15.961295+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/permissions-modules.test.ts

## Purpose
Unit tests for authorization assertions that depend on rules or roles declared by only one module (`access`, `observability`, or `locales`). It was split out of `permissions.test.ts` so that builds omitting those modules can skip these cases. The `// requires-module: access, observability, locales` header at the top of the file declares that dependency.

## Key elements
- **`the real shared authorization files`**: checks that `AUDIENCE_ROLES.guest.permissions` is non-empty.
- **`role management`**: filters `PRESET_ROLES` for roles holding `assign:Role` and expects exactly `['admin', 'system']`. The `system` role is described as the actor that aliases admin. The comment explains that protection comes from this rule rather than from role rank.
- **`the audience of a caller`**: expects `keysInScope('operator', 'platform', 'customer')` to equal `['read:ObservabilitySnapshot']`, so a platform caller gets no shop rule from its audience.

## Relationships
- Imports `AUDIENCE_ROLES`, `keysInScope` and `PRESET_ROLES` from `@kernel/permissions` (`src/kernel/permissions.ts`) and tests them directly against the real definitions, with no mocks.

## Notes
- The expected values depend on which modules are present. This is why the file is gated by `requires-module`.
- The `assign:Role` test hard-codes the holder list and order (`admin`, `system`). Adding another role with that permission, or reordering the presets, will break it.
