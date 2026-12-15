---
source: src/modules/returns/tests/integration/proof-of-sending.test.ts
source_sha256: 8071784d36040366831df1eb5fb492a3f04ce9b8881a93ad6f902fccc4aeba18
context_sha256: 2cdd9817839f47bbadbe90405052846b0c487e13b0fa06b3176b3084ed404cec
generated_at: 2026-12-14T14:07:10.212312+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/integration/proof-of-sending.test.ts

## Purpose
Integration test suite for the buyer's proof of sending on a return. It runs against a real test database and the real `fake` payment provider. It checks that on a withdrawal the proof opens the refund immediately and only once. On a faulty item (`defective`) the proof is only recorded. Goods arriving afterwards neither open a second refund nor allow a handling deduction to come out of one.

## Key elements
- **Setup**: `setupTestDb()`, `registerCheckoutModules([paymentsModule, returnsModule])` in `beforeEach`. `afterEach` calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- **Audit port mock**: `jest.mock` replaces `@infrastructure/observability/audit` with `auditPortMock()` from `@tests/ports`. It is replaced, not spied on.
- **`proofOn(sentAt)`**: builds the carrier document (`Poste Italiane`, `RR123456789IT`).
- **`approvedReturn(reason)`**: fixture with a unique buyer email per call. It creates a user, a 30.00 shirt product, and an order of 2 shirts. It then reserves stock, creates and confirms a payment intent with `pm_card_visa`, and carries the order to `delivered`. Finally it creates a return, which it approves via admin unless the reason is `withdrawal`. It returns `{ shirt, orderId, returnId }`.
- **`receiveOnStaleRead(returnId, remedy, staleReads)`**: simulates a race. The proof is saved, then `receiveReturn` is served a stale pre-proof copy through a `findById` spy. Its claim loses and it re-reads once. With `staleReads = 2` the retry loses too.
- **`describe('a proof of sending on a withdrawal')`** covers:
  - The refund is stamped as due at the end of the 14th shop day, via `withdrawalRefundDueBy`. It is due on the proof date instead if that is later.
  - The refund amount is `60.00`.
  - The document is stored and one `proof_of_sending_recorded` timeline row is written, naming the return.
  - A second call returns 409 `RETURN_PROOF_ALREADY_RECORDED` and opens no second refund.
  - The `recordProof` action turns off after a proof is recorded.
  - The `cancel` action turns off only for the withdrawal.
  - A return that is not waiting for its goods is refused with `RETURN_NOT_RECEIVABLE`.
  - A future date returns 422 `RETURN_PROOF_DATE_INVALID` on `sentAt`, and nothing is recorded.
  - Staff cancel is refused with 409 `RETURN_REFUND_OPEN`.
- **`describe('the goods arriving after a proof on a withdrawal')`**: starts with a restock and no second refund, and the return closes because the refund is settled. The rest of this block is not shown here.

## Relationships
- **Return module** (`returns/model`): `returnModel` is imported and used to backdate `requestedAt` with `updateOne`. The other return imports (`../../module`, `../../services`, `../../repository`) are the unit under test: `returnService` provides `recordProofOfSending`, `receiveReturn`, `cancelReturn`, `createReturn`, `approveReturn` and `withActions`.
- **Payments** (`@modules/payments`, `payments/module`, `payments/tests/factories`): `paymentService` creates and confirms intents. `paymentsModule` is registered for the tests. `storedRefundStamps` reads the refunds opened on an order. The `fake` provider double lives at `scenarios/support/doubles/payments/fake` and is imported as `fakePaymentProvider`. The visible portion does not use it.
- **Orders** (`@modules/orders`, `orders/tests/factories`): `withdrawalRefundDueBy` supplies the expected due date. `createOrder`, `toOrderItem` and `timelineOf` build the fixture and read the timeline.
- **Inventory** (`inventoryService`): `reserveForOrder` reserves stock in the fixture.
- **Delivery** (`delivery/tests/factories`): `carryOrderTo(orderId, 'delivered')` moves the order to delivered.
- **Products** (`products/tests/factories`): `createProduct`, plus `countersOf`, which is imported but not used in the visible portion.
- **Kernel events** (`@kernel/events`): `resetDomainEvents` clears event state between tests.
- **Audit** (`@infrastructure/observability/audit`): replaced by a port mock. `observePort` and `auditPort` are imported for use in the part of the file not shown.
- **Shared test helpers** (`@tests/*`): `setupTestDb`, `registerCheckoutModules`, `drain`, `eventually`, `withEnvironmentOverrides`, caller helpers (`asAdmin`, `asCustomer`, `callerContextAs`, `testCallerContext`) and `asReject`.

## Notes
- `approvedReturn('withdrawal')` is not approved by staff. Only non-withdrawal reasons call `approveReturn`. In these tests a withdrawal return is already receivable.
- `receiveOnStaleRead` calls `drain()` before installing the stale-read spy, so only the receipt sees the stale copy. It also calls `jest.restoreAllMocks()` before returning.
- Fixture emails are made unique with a module-level `buyers` counter.
