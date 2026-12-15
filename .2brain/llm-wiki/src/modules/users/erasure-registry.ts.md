---
source: src/modules/users/erasure-registry.ts
source_sha256: efbf6b6766b1b276a84140f30046861031b6cdf3d6975f4c2e696f3bdce8ab57
context_sha256: 1dbec5cfe5e4f1876c37e72ac1beaedf7374730ebfef614da5067b0e2d3d07d8
generated_at: 2026-12-14T14:34:51.026480+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/erasure-registry.ts

## Purpose
Holds the `users` module's view of the `personalData.erase` registry: lists of personal-data erasers and minimisers that are supplied once at boot rather than assembled here. `users` cannot import `src/modules/*` to collect every module's manifest entries, so the app tier builds the lists and injects them through the setters in this file.

## Key elements
- `setPersonalDataErasers(registered)` — replaces the module-level list of `PersonalDataEraser`s. Called once at boot; tests call it again to install a fixture and to restore an empty list.
- `personalDataErasers()` — returns the registered erasers in declaration order (empty until set).
- `setPersonalDataMinimisers(registered)` — replaces the module-level list of `PersonalDataMinimiser`s. Same boot-once and test-fixture usage as the eraser setter.
- `personalDataMinimisers()` — returns the registered minimisers in declaration order (empty until set).

## Relationships
- `src/kernel/registry.ts` — source of the `PersonalDataEraser` and `PersonalDataMinimiser` types (type-only import).
- `src/modules/users/module.ts` — its `onRegistered` hook builds the list with `resolvePersonalDataErasers(modules)` once every enabled module is known, and hands it in here.
- `src/modules/users/services/reaper.ts`, `src/modules/users/services/remove.ts` — sibling services in the same module, listed as graph neighbors. They are presumably the readers of these lists, but the file itself doesn't show this.
- `src/modules/users/tests/integration/erasure-roles.test.ts`, `src/modules/users/tests/integration/service.test.ts` — integration tests that are graph neighbors. The file's docs say tests call the setters to install fixtures and restore an empty list.

## Notes
- State is plain module-level `let` variables, so the lists are process-global and each setter fully replaces the previous list rather than appending.
- Both lists are empty until the app tier supplies them, so any reader that runs before `onRegistered` sees no erasers or minimisers.
- Tests that install fixtures should restore an empty list afterwards to avoid leaking state between tests.
