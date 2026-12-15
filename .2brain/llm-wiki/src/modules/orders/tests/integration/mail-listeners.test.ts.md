---
source: src/modules/orders/tests/integration/mail-listeners.test.ts
source_sha256: 65dd04a6de90030d01abbb537997c73fec5ca3185e9a1253cd0f084a669b6b52
context_sha256: bd78d3e4de4a737c528f442005b71277feb1d3badd80ca99d22072c1325c9e00
generated_at: 2026-12-14T13:30:34.475532+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/mail-listeners.test.ts

## Purpose
Integration tests for the orders module's buyer-mail listeners on `order.created` and `order.canceled`. They check four behaviors: the event alone is enough to send a mail, the cancel cause picks which mail is sent, a failing mail never fails the act, and every cancel path records its cause on the outbox row it writes. The module doc links to `docs/modules/shop.md#customer-mail`.

## Key elements
- **`jest.mock('@infrastructure/adapters/mailer')`**: replaces `enqueueEmail` with a `jest.fn()` (`mockEnqueueEmail`), so the tests assert which mail was queued, not its copy.
- **`seedOrder(paymentMethod)`**: creates a user, a product and an order with one item. The payment method is `'card'` (default), `'bank_transfer'` or `'unset'`. `'unset'` writes no method, as for a staff-created order. It returns `{ user, order, orderId }`.
- **`templates()`**: returns the template names passed to `enqueueEmail` so far, in order.
- **`order.created` suite**:
  - Emitting `ORDER_CREATED` with only `{ orderId }` enqueues `orders.order-confirm` to the order's email.
  - `orderService.mailOrderPlaced` resolves and sends nothing for a missing order (`MISSING_ID`).
  - It resolves and logs `'mailBuyer: sending the buyer mail failed.'` via `logger.error` when the queue throws.
- **`order.canceled` suite**:
  - A table-driven `it.each` over cause and payment method gives these results:

    | Cause | Payment method | Mail sent |
    |---|---|---|
    | `customer`, `operator` | any | `orders.order-canceled` |
    | `reservation_expired` | card or unset | `orders.order-hold-expired` |
    | `reservation_expired` | bank transfer | none (`payments` answers an unsent transfer) |
    | `withdrawal`, `erasure`, `payment_mismatch` | any | none |

  - `mailOrderCanceled` resolves when the queue throws.
  - `cancelOnRequestById` still succeeds when the mail fails, and exactly one `ORDER_CANCELED` outbox row exists.
- **"every cancel door" suite**: calls each cancel entry point, then asserts the `ORDER_CANCELED` outbox row's payload contains `{ orderId, cause }`. The entry points are:
  - `cancelOnRequestById`, as customer and as admin
  - `withdrawById`
  - `expireReservationById`
  - `cancelForErasureById`
  - `cancelForPaymentMismatchById`

## Relationships
- `@kernel/events`: `emitDomainEvent` triggers the listeners, and `resetDomainEvents` runs in `afterEach`.
- `@kernel/registry` and `../../module`: `registerModules([ordersModule])` runs in `beforeEach` to wire up the listeners.
- `@kernel/outbox`: `outboxEventModel` is queried for cancel rows, and `settleOutboxNudges` flushes pending nudges.
- `../../services` and `../../services/cancel`: provide `orderService` methods and `cancelForErasureById`. The `CancelCause` type is imported from `services/cancel`.
- `../../events`: provides the `ORDER_CREATED` and `ORDER_CANCELED` constants.
- `@infrastructure/adapters/mailer`: mocked, as described above.
- `@infrastructure/adapters/logger`: its `logger` is spied on and silenced in the failure cases.
- Test support:
  - `@tests/setup-test-db` (`setupTestDb`)
  - `@tests/callers` (`asAdmin`, `asCustomer`, `testCallerContext`)
  - `@tests/ids` (`MISSING_ID`)
  - the users, products and orders `factories` (`createUser`, `createProduct`, `createOrder`, `toOrderItem`)

## Notes
- `beforeEach` clears the mailer mock and re-registers the module. `afterEach` resets domain events and restores spies.
- The "still cancels when the mail fails" test uses a persistent `mockImplementation` that throws. `mockClear` doesn't reset implementations, but `jest.restoreAllMocks()` in `afterEach` may be what resets it.
- In the "every cancel door" suite, the `cancel` callbacks take `(orderId, userId)`. Only the customer and withdrawal paths use the user.
