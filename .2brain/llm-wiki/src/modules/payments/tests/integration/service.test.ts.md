---
source: src/modules/payments/tests/integration/service.test.ts
source_sha256: b61178dc425888e98b425dbe548bc931cc6c18fbd52471173815edbe9f21cb58
context_sha256: ba70dfa0d553d2eb377488db9dbd830e9969c68bac18d85a61421d682dfae9c8
generated_at: 2026-12-19T12:02:40.319084+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/service.test.ts

## Purpose
Integration tests for the payments service (`paymentService`). They pin its core invariants:
- The intent freezes the order's total, shipping included.
- A confirm moves the order `pending → paid` conditionally, so the payment row only says `succeeded` when the order does.
- A decline is retryable.
- A refund (the `order.canceled` listener) happens at most once.

The tests run against real Mongo, because the guarantees come from conditional writes. The payment provider is the real `fake` one, not a mock.

## Key elements
- **`jest.mock` of the audit port**: replaces `@infrastructure/observability/audit` with `auditPortMock()` from `@tests/ports`. It is a replacement, not a spy.
- **`setupTestDb()` and `beforeEach(seedStartingRates)`**: set up the database and seed tax rates for each test.
- **Fixtures**:
  - `GOOD_METHOD` is `'pm_card_visa'`, an opaque handle rather than a card number.
  - `orderFor(price, quantity)` creates a user, a product and an order. It defaults to 25.00 × 2.
  - `auth(user)` returns a customer caller.
  - `paidOrder()` creates an order and pays it by card with `payByCard`.
- **`describe('createIntent')`** covers these cases:
  - The amount equals the order's own `totalPrice`. A regression test covers an under-charge where shipping was left out, using a 115.00 express order.
  - Asking twice returns the same intent, leaving one payment per order.
  - An order that isn't the caller's returns 404.
  - A non-pending order returns 409 `PAYMENT_ORDER_NOT_PAYABLE`.
  - The method is written as `card`.
- **`describe('confirmPayment')`** covers these cases:
  - The order becomes `paid`, and the payment becomes `succeeded` with `cardLast4` `4242`.
  - A bank-transfer order flips to `card` once a card pays it, but stays `bank_transfer` when `recordOfflinePayment` records it by hand (JB8).
  - A decline returns 409 `PAYMENT_DECLINED`, leaves the order `pending`, and the same payment confirms later with a good card.
  - Another user's payment returns 404.
  - A second confirm returns 409 `PAYMENT_NOT_CONFIRMABLE`.
  - The visible file also starts a test that a new intent is refused once the money has moved.
- **Other imports** suggest further coverage of webhooks (`deliver`, `signFakeDelivery`, `WebhookRejected`, `WebhookProviderUnknownError`), refunds (`refundOrderPayment`), outbox/events, inventory and role-based callers. The visible content doesn't show those tests.

## Relationships
- `scenarios/support/doubles/payments/fake.ts`: supplies the fake provider (`fakePaymentProvider`), `setFakeOutcome`, `signFakeDelivery` and `FAKE_DECLINE_METHOD`, which forces a decline.
- `src/infrastructure/observability/audit.ts`: imported as `auditPort`, and mocked out for the whole file.
- `src/kernel/access/tenant.ts`: provides `DEPLOYMENT_TENANT_ID`.
- `src/kernel/events.ts`: provides `resetDomainEvents`.
- `src/kernel/outbox.ts`: provides `outboxEventModel` and `settleOutboxNudges`.
- `src/modules/access/tests/factories.ts`: provides `seedMembership`.
- `src/modules/orders/index.ts` and `src/modules/orders/services/index.ts`: the tests import `orderService` and `ORDER_STATUS_CHANGED` from `@modules/orders`, and use `orderService` to check order status.
- `src/modules/orders/tests/factories.ts`: provides `createOrder`, `forceOrderStatus`, `readOrder` and `toOrderItem`.
- `src/modules/inventory/index.ts` and `src/modules/inventory/services/index.ts`: the tests import `inventoryService` from `@modules/inventory`.
- `src/modules/payments/events.ts`: provides `PAYMENT_SUCCEEDED`.
- `src/modules/payments/model.ts`: provides `paymentModel`.
- `src/modules/payments/module.ts`: imported as `paymentsModule`.
- `src/modules/payments/providers/index.ts`: provides `WebhookRejected` and `ProviderWebhookEvent`.

## Notes
- Errors are checked through `asReject(result)`, asserting the `status` and the stable `errors[0].code`.
- Access to someone else's order or payment is reported as 404 ("absence"), not 403.
- The test header names the service as living in `src/modules/payments/services/`.
- The file also imports `refundOrderPayment` and `payByCard` from payments `tests/factories` (the former via `../factories`), and imports helpers from other modules' test factories (users, products, tax-rules).
