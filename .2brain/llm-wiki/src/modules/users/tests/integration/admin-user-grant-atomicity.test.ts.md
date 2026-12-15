---
source: src/modules/users/tests/integration/admin-user-grant-atomicity.test.ts
source_sha256: 6c021032dcf17f19d5d718a6870cb42ae2053ab0339e80a620bc5d57ed18aa7f
context_sha256: 78e8a3f50741ba9d8e783ed73dfe8ec9944ae634dfa6dcfd8d16802ba24fe911
generated_at: 2026-12-14T14:43:12.548386+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/admin-user-grant-atomicity.test.ts

## Purpose
Integration test verifying that an admin user create, or a role-assignment call (the "role door"), is atomic with its role grant. The grant is checked, and a refusal audited, before any write. If the role write fails, the whole write rolls back instead of leaving a half-made account. The `users` module performs the writes. The `access` module, which `users` depends on, owns the `membershipModel` write that the tests force to fail.

## Key elements
- **`jest.mock('@infrastructure/observability/audit')`**: keeps the real module but replaces `emitAuditEvent` with a plain `jest.fn()`. It also replaces `recordAudit` with a version that builds the event via `buildAuditEvent` and passes it to that mock. It does nothing when there is no context.
- **`setupTestDb()`** and **`afterEach(jest.restoreAllMocks)`**: set up a test database and undo the spies after each test.
- **`failMembershipWrites()`**: spies on `membershipModel.findOneAndUpdate` so its `exec()` rejects with `Error('mongo is down')`.
- **`userService.create` tests**:
  - A `moderator` creating a user with role `admin` gets `{ success: false, status: 403 }`. `userRepository.create` is never called, and a failure-outcome `ROLE_ASSIGNED` audit event carrying `role: 'admin'` is emitted.
  - With the membership write failing and `userRepository.deleteOne` also forced to reject, creating a `support` user as `admin` rejects. No user row remains for that email, so the result does not depend on a compensating delete.
- **`the role door` test**: for an existing `customer`, `userService.assignUserRole(..., 'support', admin)` rejects with `'mongo is down'`. The user's `updatedAt` is unchanged, so neither the stamp nor the role was committed.

## Relationships
- `src/modules/users/services/index.ts`: supplies `userService`, the unit under test.
- `src/modules/users/repository.ts`: `userRepository` is imported via `../factories` and spied on (`create`, `deleteOne`). It is also queried with `findOne` and `findById` to check what is stored.
- `src/modules/users/tests/factories.ts`: provides `createUser` and `userRepository`.
- `src/modules/access/tests/factories.ts`: provides `membershipModel`, the write that is forced to fail, and `accessAuditActions`.
- `src/infrastructure/observability/audit.ts`: partially mocked. Its real `buildAuditEvent` is kept, while `emitAuditEvent` and `recordAudit` are replaced.
- `src/modules/access/audit.ts`: not imported directly. The audit action constants are reached through the access factories.
- `tests/support/setup-test-db.ts`, `callers.ts`, `ports.ts`, `stub.ts`: helpers for the DB setup, `callerContextAs(role)`, `observePort` (used to observe the mocked `emitAuditEvent`), and `asStub`.

## Notes
- `observePort` needs a plain `jest.fn()` behind the module namespace, which is why the audit module is mocked by hand (see `tests/support/ports.ts`).
- The `moderator` caller can create accounts but cannot grant `admin`, which is what makes the escalation case a refusal.
- The `userRepository.deleteOne` rejection in the create test rules out a compensating-delete rollback. Atomicity has to come from the write itself.
