---
source: src/modules/users/tests/integration/admin-user-grant-atomicity.test.ts
source_sha256: 6c021032dcf17f19d5d718a6870cb42ae2053ab0339e80a620bc5d57ed18aa7f
context_sha256: 78e8a3f50741ba9d8e783ed73dfe8ec9944ae634dfa6dcfd8d16802ba24fe911
generated_at: 2026-12-19T12:23:49.296371+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/admin-user-grant-atomicity.test.ts

## Purpose
Integration test verifying that an admin user create, or a call to the role door (`assignUserRole`), plus its role grant, is a single transaction. The grant is checked, and any refusal audited, before a write happens. If the role write fails, the whole operation rolls back, so no half-made account is left behind. Each case forces the membership write to fail, then inspects what was stored.

## Key elements
- `jest.mock('@infrastructure/observability/audit', ...)`: keeps the real module but replaces `emitAuditEvent` with a plain `jest.fn()`. It also replaces `recordAudit` with a version that calls `buildAuditEvent` and forwards the result to that mock. It does nothing when there is no context.
- `failMembershipWrites()`: spies on `membershipModel.findOneAndUpdate` so its `exec()` rejects with `Error('mongo is down')`.
- `setupTestDb()` and `afterEach(jest.restoreAllMocks)`: set up the test database and restore the spies after each test.
- `describe('userService.create')`:
  - Escalation refusal: a `moderator` creating an `admin` gets `{ success: false, status: 403 }`. `userRepository.create` is never called, and a failure-outcome `ROLE_ASSIGNED` audit event with `role: 'admin'` is emitted.
  - Role-write failure: with membership writes failing and `userRepository.deleteOne` also mocked to reject, `create` as `admin` for the `support` role rejects, and no user row exists for that email. This shows rollback does not depend on a compensating delete.
- `describe('the role door')`: `assignUserRole` as `admin` rejects with `'mongo is down'`, and the user's `updatedAt` is unchanged. Neither the stamp nor the role is committed.

## Relationships
- `src/modules/users/services/index.ts`: supplies `userService`, the code under test (`create`, `assignUserRole`).
- `src/modules/users/tests/factories.ts`: supplies `createUser` to seed a `customer` and `userRepository` to spy on and query. The repository is the one in `src/modules/users/repository.ts`.
- `src/modules/access/tests/factories.ts`: supplies `membershipModel`, whose write is forced to fail, and `accessAuditActions` for the expected audit action. The `access` module owns that write (see `src/modules/access/audit.ts` for its audit actions).
- `src/infrastructure/observability/audit.ts`: the module that is partially mocked (real exports kept, `emitAuditEvent` and `recordAudit` replaced). The test observes audit output through the mocked `emitAuditEvent`.
- `tests/support/*`: `setup-test-db` (DB lifecycle), `callers` (`callerContextAs(role)`), `ports` (`observePort`), and `stub` (`asStub` for typing the fake query result).

## Notes
- `observePort` needs a plain `jest.fn()` behind the namespace export, so the audit module is mocked by hand. See `tests/support/ports.ts`.
- The `moderator` role can create accounts but cannot grant `admin`. That is what makes the first case an escalation.
