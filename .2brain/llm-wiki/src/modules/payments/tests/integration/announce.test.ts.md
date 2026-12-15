---
source: src/modules/payments/tests/integration/announce.test.ts
source_sha256: 995aede6f314d2a39fdddd988fa572e3d347e324ebd02c504d77898e80e626fe
context_sha256: 09e24c4f512dcf93046f709a61dbde3806aa49a343f0ef667601e3137347cbc7
generated_at: 2026-12-14T13:44:37.363584+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/announce.test.ts

## Purpose
Integration tests (real Mongo) verifying that `payment.succeeded` and `payment.failed` are announced through the transactional outbox. The events are written in the same transaction as the settlement or decline. They therefore exist exactly when the payment is `succeeded` (and the order `paid`) or `declined`. The file's `@see` points to `docs/modules/payments.md#why-payment-succeeded-is-written-in-the-settlement-transaction`.

## Key elements
- **`setupTestDb()`**: sets up the test database.
- **`beforeEach` / `afterEach`**: `beforeEach` registers checkout modules with `paymentsModule` and subscribes to `PAYMENT_SUCCEEDED`, recording `{ orderId, eventId }` into `heard`. `afterEach` calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- **`placedOrder()`**: creates a user and a product (`onHand: 10`), then places a real order for quantity 2 via `orderService.create`, using an admin caller context.
- **`payFor(orderId, user)`**: calls `createIntent`, then `confirmPayment` with `pm_card_visa`.
- **`awaitingConfirmation()`**: a placed order with an unconfirmed card intent, which is the state a decline lands on. It returns the order id.
- **Test groups**:
  - *A settlement that completes*:
    - One `published` outbox row is created. Its `aggregateId` is the order id, and the subscriber hears it once with `eventId` equal to the row's `_id`.
    - Confirming the same payment again adds no second row.
  - *A settlement that dies after charging*:
    - When the inventory commit for the order rejects, no event is written or heard, and the payment stays `requires_confirmation`.
    - When the order is canceled during the provider's confirm call, no `payment.succeeded` is announced. The comment says the refund path owns that case.
  - *A declined payment*:
    - `recordDecline` returns a `declined` payment. It writes one `payment.failed` outbox row, which is delivered once.
    - If `outboxEventModel.create` rejects, the decline rolls back. The status stays `requires_confirmation` and no row exists.
    - A decline that lost its race, because the payment is already `succeeded`, returns a null result and writes no row.

## Relationships
- **`@kernel/outbox`**: provides `outboxEventModel` (queried and spied on), `settleOutboxNudges`, and `relayOutbox`.
- **`@kernel/events`**: provides `onDomainEvent` and `resetDomainEvents`, used to observe delivered events.
- **`payments/events`**: provides the `PAYMENT_SUCCEEDED` and `PAYMENT_FAILED` names.
- **`payments/services`** (`paymentService`): provides `createIntent` and `confirmPayment`.
- **`payments/services/announce`**: provides `recordDecline`, which is tested directly.
- **`payments/repository`**: provides `findByOrderId` and `updateStatusIfIn`, used to inspect and force payment state.
- **`payments/module`**: registered through `registerCheckoutModules`.
- **`orders`**: `orderService` creates and cancels orders.
- **`inventory`**: `inventoryService` is spied on so the inventory commit for an order rejects.
- **`scenarios/support/doubles/payments/fake`**: `fakePaymentProvider` is spied on so the order is canceled mid-confirm.
- **Test factories and helpers**: `createUser`, `createProduct`, and `@tests/callers` (`asCustomer`, `testCallerContext`, `callerContextAs`).

## Notes
- Failure cases use `jest.spyOn(...).mockRejectedValueOnce` or `mockImplementationOnce`. Their effects are cleared by `restoreAllMocks`.
- Tests call `settleOutboxNudges()`, and sometimes `relayOutbox()`, before asserting. Delivery to subscribers goes through the outbox rather than happening inline.
