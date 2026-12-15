---
source: src/modules/zammad/tests/integration/replay.test.ts
source_sha256: df654a05dfa37f714df9aac69b6c3a20bbb804bad3e2b3eb2b1f9c455c3e5820
context_sha256: 1cd7110f858ecc2868b4464824e07efa20714b0bc6036657917872b981123d12
generated_at: 2026-12-14T15:13:00.434526+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/replay.test.ts

## Purpose
Integration tests for the replay of Zammad erasures, the recovery path used after Zammad alone is restored from a dump. Erase jobs completed since the dump go back to pending, and the same worker files the privacy tasks again. A customer the restored Zammad doesn't hold counts as done, and a restoration-log audit row is written.

## Key elements
- `zammad` (`useZammad()`): the Zammad stub for the running case. It exposes `addUser`, `users`, `privacyTasks` and `privacyTaskOutcome`.
- `jobState()`: reads the state of the single `zammadEraseJobModel` document.
- `eraseAndComplete(zammadUserId, email)`: creates a verified user, links it to a Zammad customer with `upsertCustomer`, adds the customer to the stub, erases the account, then runs `sweepErasures`. This leaves one completed job.
- `filed()`: maps the stub's `privacyTasks` to `[deletable_type, deletable_id]` pairs.
- `jest.mock` of the audit port with `auditPortMock()`, plus `observePort(auditPort.emitAuditEvent)` to spy on emitted audit events.
- Test cases:
  - Only jobs completed since `since` are reopened. A 612 job from before the dump is not, and a 613 job from after it is. Only `['User', 613]` is refiled, and the return value is 1.
  - A customer missing from the restored stub is counted as done. No task is filed and the job stays `completed`.
  - The replayed-erasures audit action is emitted with metadata `{ by, snapshot, since (ISO), reopened }`.
  - A job that is still pending, because the outcome was `'in process'`, is left alone. Running replay twice returns `[0, 0]` and leaves only one filed task.

## Relationships
- `src/modules/zammad/services/index.ts`: supplies `zammadService`, whose `replayErasures` and `sweepErasures` are the code under test.
- `src/modules/zammad/tests/harness.ts`: supplies `useZammad` and `eraseAccount`.
- `src/modules/zammad/model.ts` and `src/modules/zammad/repository.ts`: `zammadEraseJobModel` is queried for job state, and `upsertCustomer` seeds the user-to-customer link.
- `src/modules/zammad/audit.ts`: supplies `zammadAuditActions`, whose `ZAMMAD_ERASURES_REPLAYED` action the audit assertion expects.
- `src/infrastructure/observability/audit.ts`: mocked, so emitted events can be asserted.
- `src/modules/users/tests/factories.ts`: `createUser`.
- `tests/support/setup-test-db.ts` and `tests/support/ports.ts`: `setupTestDb()` provides the test database, and `observePort` and `auditPortMock` provide the audit mock.

## Notes
- The first test uses a real 1.1 s `setTimeout` to put the dump time between the two erasures. It sets `dump` to now + 1000 ms, then waits. This is presumably to get distinct timestamps, so the test is slow by design.
- The tests simulate the restored Zammad by clearing `privacyTasks` and, in the first test, re-adding both users. The second test simply never re-adds the customer.
