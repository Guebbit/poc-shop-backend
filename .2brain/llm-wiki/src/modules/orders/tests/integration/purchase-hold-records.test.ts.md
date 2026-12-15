---
source: src/modules/orders/tests/integration/purchase-hold-records.test.ts
source_sha256: ff88a5e92eebf54d6c7ea91e99ebc50169a306c2239ba0a2c71e79f2b5b5ccd6
context_sha256: c3192e4227f65facf77f2418ce7e1b295f5e2bc41ea67bb401d272503ef8dfa1
generated_at: 2026-12-14T13:31:57.061510+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/purchase-hold-records.test.ts

## Purpose
Integration tests for the orders module's purchase hold records. Per its module doc, they cover the two staff doors, the shop's own atomic doors, the staff list, what the account answer and data export show while a hold is in force, and the audit row each write leaves. Tests run against a real test database. The audit port and mail queue are mocked.

## Key elements
- **Mocks:** `@infrastructure/observability/audit` is replaced with `auditPortMock()` from `@tests/ports`, not spied on. `@infrastructure/adapters/mailer` is replaced with a bare `enqueueEmail` jest mock, so cases assert which mail was queued.
- **`setupTestDb()`:** sets up the test database. A `beforeEach` resets `mockEnqueueEmail` and makes it resolve `undefined`, because the buyer mail chains `.catch` on the queue's promise.
- **Helpers:**
  - `holdMails()` filters enqueue calls to the `orders.purchase-hold-placed` template.
  - `storedRecord(id)` reads the record through `purchaseHoldRepository.findByUserId`, bypassing the service.
  - `createHeldUser(record, user)` creates a user and a stored hold record directly. This sets up states a door can't produce, such as an ended hold the sweep hasn't reduced yet or a flag with no hold.
  - `DAY`, `inDays()`, `AUTOMATIC_BASIS` (`{ cancelCount: 3, windowDays: 7 }`) and `auditedAction()` are small fixtures and matchers.
- **`describe('setPurchaseHold')`:**
  - A manual hold is stored with a trimmed note, `reason: 'staff'` and `setBy`.
  - A past end date gets a 422 naming the `until` field, and nothing is stored.
  - An unknown account gets a 404.
  - A staff target the caller may not manage gets `ROLE_MANAGEMENT_REQUIRED`.
  - The write is audited with `ADMIN_ORDER_PURCHASE_HOLD_SET`.
- **`describe('placing a hold that is already in force')`:**
  - An identical repeat gets a 409 `ORDER_PURCHASE_HOLD_ALREADY_SET`, with no extra mail, no audit and an unchanged `setAt`.
  - A different note replaces the hold and sends a second mail.
  - An automatic hold with the same end date is not treated as a repeat. It becomes a `staff` hold.
- **`describe('liftPurchaseHold')`:**
  - Lifting ends the hold, restarts the count (`purchaseHoldCountingSince` returns a `Date`) and audits `ADMIN_ORDER_PURCHASE_HOLD_LIFTED`.
  - An account with no hold and no flag gets a 409 `ORDER_PURCHASE_HOLD_NOT_SET`, with no audit and no `resetAt`.
  - The audit metadata is `{ inForce: true }` or `{ inForce: false }`, depending on whether the hold was still in force. Ended holds and flagged accounts whose hold the sweep already removed give `false`.
  - One case covers clearing the review flag, where a repeat is refused with no second row.
- The file is imported from `purchase-hold-records` for `flagPurchaseHoldReview`, `reapExpiredPurchaseHolds` and `takeAutomaticPurchaseHold`. It also imports `withTransaction`, `ordersJobs` and `outboxEventModel`. The visible part of the file doesn't use any of these.

## Relationships
- **`src/modules/orders/services/index.ts`:** `orderService` supplies `setPurchaseHold`, `liftPurchaseHold` and `purchaseHoldOf`, the main surface under test.
- **`src/modules/orders/services/purchase-hold-records.ts`:** supplies `purchaseHoldCountingSince` and the atomic and sweep functions listed above.
- **`src/modules/orders/repository.ts`:** `purchaseHoldRepository` is used to read stored records directly.
- **`src/modules/orders/audit.ts`:** `ordersAuditActions` provides the expected audit action names.
- **`src/infrastructure/observability/audit.ts`:** mocked; `observePort` records the emitted audit events.
- **`src/infrastructure/adapters/mailer.ts`:** mocked to capture queued buyer mails.
- **`src/infrastructure/http/response.ts`:** `ResponseReject` is used to type-narrow failure results (`status`, `errors`).
- **`src/infrastructure/runtime/database.ts`, `src/kernel/outbox.ts`, `src/modules/orders/jobs.ts`:** imported (`withTransaction`, `outboxEventModel`, `ordersJobs`), but the visible part of the file doesn't use them.
- **`src/modules/orders/tests/factories.ts`:** `createPurchaseHold` and `PurchaseHoldOverrides` build stored records.
- **`src/modules/users/tests/factories.ts`:** `createUser` creates accounts, optionally with a role.
- **`tests/support/setup-test-db.ts`, `tests/support/ports.ts`, `tests/support/callers.ts`:** `setupTestDb`, `observePort`, `auditPortMock`, `callerContextAs` and `testCallerContext` come from here.

## Notes
- Mocks are declared with `jest.mock` for the audit port and the mailer. A comment says the audit port is replaced, not spied on.
- Time-based cases use real `Date.now()` offsets through `inDays`, not fake timers, at least in the visible part.
- Cases that create state a door can't produce use `createHeldUser` instead of the service calls.
