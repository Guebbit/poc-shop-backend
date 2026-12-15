---
source: src/modules/users/tests/integration/figures.test.ts
source_sha256: e24f63c0058f5af07096e6b3bb0779122e6417c0b183c202bc5c9d945ba9013e
context_sha256: 8ad8889e9ff6e201d85eb938ffc9b294f5bccb542dec4b842ecd58eafa0a6803
generated_at: 2026-12-14T14:44:07.797632+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/figures.test.ts

## Purpose
Integration test for the single figure the `users` module contributes to the observability overview: `users.total`, the count of live (not soft-deleted) accounts. It checks both which figures the module declares and how the count is computed against a real test database.

## Key elements
- `setupTestDb()` call: prepares the test database for the suite.
- Test `declares exactly users.total`: resolves figures from `[usersModule]` and asserts the only key is `users.total`.
- Test `counts live accounts, ...`: gets the `users.total` function, expects `0` on an empty DB, then creates five users and expects `3`.
  - Counted: a verified user, a disabled user (`active: false`), and an unverified user.
  - Not counted: a user reaped by the system (`deletedAt` set, `deletedBy: 'reaper'`) and an owner-scheduled deletion (`deletedAt`, `deletedBy: 'owner'`, `purgeAt` one day ahead).

## Relationships
- `src/kernel/registry.ts`: supplies `resolveFigures`, which turns a list of modules into a map of figure name to async total function.
- `src/modules/users/module.ts`: the default export `usersModule` is the module under test and provides the figure declaration.
- `src/modules/users/tests/factories.ts`: supplies `createUser`, used to insert users with specific `email`, `verifiedAt`, `active`, `deletedAt`, `deletedBy` and `purgeAt` values.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb` (imported via the `@tests/setup-test-db` alias).

## Notes
- "Live" means `deletedAt` is not set. Disabled and unverified accounts still count, and an owner-scheduled deletion is excluded because it also stamps `deletedAt`.
- The figure function is called with no arguments and returns a promise.
