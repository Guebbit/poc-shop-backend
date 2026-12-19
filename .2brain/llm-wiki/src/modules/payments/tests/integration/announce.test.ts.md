---
source: src/modules/payments/tests/integration/announce.test.ts
source_sha256: e3ec12bfc95081994c873e2c5398a10b2f3031c81109751ffd2b74349743626b
context_sha256: 21245f5fa19e6df63e11b7fb56d004a722f559cef4cd0c0c97a694ea75d1f054
generated_at: 2026-12-19T11:59:58.311759+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/announce.test.ts

## Purpose
Integration tests (real Mongo) verifying that `payment.succeeded` and `payment.failed` are announced through the transactional outbox. The tests check that an event row exists exactly when the underlying state change committed. A successful settlement gives a `succeeded` payment, a `paid` order and one outbox row. A decline, a rollback or a lost race gives no row.

## Key elements
- **Setup**: `setupTestDb()`, `seedStartingRates` before each test, and `registerCheckoutModules([paymentsModule])`. A `PAYMENT_SUCCEEDED` subscriber records `{ orderId, eventId }` into the `heard` array. `afterEach` calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- **`placedOrder()`**: creates a user and a product (`onHand: 10`), then places a real order for 2 units through `orderService.create`.
- **`payFor(orderId, user)`**: calls `createIntent`, then `confirmPayment` with `pm_card_visa`.
- **`awaitingConfirmation()`**: places an order and creates an intent that nobody confirms. This is the state a decline lands on.
- **`describe('a settlement that completes')`**
  - A successful payment yields exactly one outbox row, with name `payment.succeeded`, `aggregateId` equal to the order id, and status `published`. The subscriber hears it once, and its `eventId` equals the row `_id`.
  - Confirming the same payment again adds no second row.
- **`describe('a settlement that dies after charging')`**
  - `commitForOrder` is mocked to reject. No event is announced, and the payment stays `requires_confirmation`.
  - The order is canceled during the provider's `confirm` call. No `payment.succeeded` is announced, because the refund path owns that case.
- **`describe('a declined payment')`**
  - `recordDecline(orderId, {})` returns a payment with status `declined`. It writes one `payment.failed` outbox row, which is published once with a matching `eventId`.
  - If `outboxEventModel.create` rejects, `recordDecline` rejects and the decline is rolled back. The payment stays `requires_confirmation` and no row is written.
  - If the payment was already moved to `succeeded` via `paymentRepository.updateStatusIfIn`, `recordDecline` returns a null result and announces nothing.

## Relationships
- **`@kernel/outbox`**: provides `outboxEventModel` for inspecting rows, `settleOutboxNudges` to flush pending outbox nudges, and `relayOutbox` to relay rows. The tests read rows from the model and spy on its `create`.
- **`@kernel/events`**: `onDomainEvent` and `resetDomainEvents` are used to subscribe to and reset domain events.
- **`@modules/payments`**
  - `services` supplies `paymentService`.
  - `services/announce` supplies `recordDecline`.
  - `repository` supplies `paymentRepository`.
  - `events` supplies the `PAYMENT_SUCCEEDED` and `PAYMENT_FAILED` constants.
  - `module` supplies `paymentsModule`, which is registered for the tests.
- **`@modules/orders`** (`orderService`) creates and cancels orders. **`@modules/inventory`** (`inventoryService`) is spied on to simulate a commit failure.
- **`scenarios/support/doubles/payments/fake`**: the fake payment provider is used, and its `confirm` is wrapped in the cancel-during-confirm test.
- **Factories**: `createUser`, `createProduct` and `seedStartingRates` come from the users, products and tax-rules test factories. `@tests/*` helpers supply the DB setup, module registration and caller contexts.

## Notes
- The header references `docs/modules/payments-refunds.md#why-payment-succeeded-is-written-in-the-settlement-transaction` for the design rationale.
- Failure cases are simulated with `jest.spyOn(...).mockRejectedValueOnce` or `mockImplementationOnce`, so they affect only a single call.
