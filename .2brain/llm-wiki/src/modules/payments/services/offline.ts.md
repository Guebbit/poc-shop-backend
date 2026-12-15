---
source: src/modules/payments/services/offline.ts
source_sha256: a3130fbef12bf91e888be9a5d6c3b13a044c4363a4c3bca26d915bcafaf0f52a
context_sha256: 41505d869bf8a7b8bdbadc5927455811ce83b8849c429ae64418fd67289c0036
generated_at: 2026-12-14T13:42:15.772493+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/offline.ts

## Purpose
Records payments that never went through the card provider, such as cash at the counter or a phone order paid by transfer. It writes the payment row and passes it to `settlePayment`, the same settlement path card payments use. The order moves `pending → paid`, stock commits, and the usual `ORDER_STATUS_CHANGED` and `PAYMENT_SUCCEEDED` events fire.

## Key elements
- `OfflinePaymentInput`: the parsed request body. It has `method` (any `PaymentMethod` except `'card'`), an optional `reference`, and an optional `receivedAt` ISO string.
- `recordOfflinePayment(orderId, input, context)`: the only export besides the input type. It returns `ResponseSuccess<PaymentDocument> | ResponseReject`. Its steps are:
  1. Reject with 422 if `receivedAt` is in the future.
  2. Load the order unscoped through the order service. Return `orderNotFound()` if it is missing.
  3. Look up any existing payment for the order. Compute `lateTransfer` with `isLateTransfer(existing, isPayable(order.status))`.
  4. Return `notPayable()` if the order isn't payable and it isn't a late transfer.
  5. If a payment already exists, call `cancelOpenIntent` so any open card intent is closed at the provider. A `PaymentInFlightError` becomes a 409 with `ERROR_CODES.PAYMENT_IN_FLIGHT`. Other errors are rethrown.
  6. Call `paymentRepository.upsertOffline` with the order total, the order currency, the method, the reference, and `receivedAt` (defaulting to now). If it returns nothing, return `notPayable()`.
  7. Call `settlePayment(payment, { status: 'succeeded' }, false, context)`. If the order was lost and this isn't a late transfer, return `settlementResponse(settlement)`.
  8. Record an audit entry (`PAYMENT_RECORDED_OFFLINE`) and emit an analytics event, then return the settled payment.

## Relationships
- **Orders module** (`@modules/orders`, whose domain and service files are among the neighbors): supplies the order service lookup, `orderTotal`, `isPayable`, `buyerIdOf`, and `ownOrderFlag`. Payability is asked of the order lifecycle instead of being compared against a status literal here.
- **Payments internals**:
  - `../domain` (`isLateTransfer`).
  - `./settlement` (`settlePayment`, `settlementResponse`).
  - The payments audit and analytics modules (`../audit`, `../analytics`), which supply the action and event names.
- **Audit and analytics**: `recordAudit` from `@infrastructure/observability/audit`, and `emitAnalyticsEvent`/`buildAnalyticsBase` from `@infrastructure/observability/analytics`.
- **HTTP and i18n**: `generateSuccess`, `generateReject`, and `fieldError` from `@infrastructure/http/response`, and `t` from `@infrastructure/i18n` for the localized messages for a future `receivedAt` and for an in-flight payment.

## Notes
- **Authorization**: the order lookup is unscoped. The function assumes `create:Payment` was already checked at the route. Recording money on the admin's own order is allowed, and the audit row gets an `ownOrder` flag.
- **Late transfers**: a transfer that arrives after its order was canceled is still recorded onto the canceled transfer payment, which is then owed back. The function does not refuse it. In that case an `orderLost` settlement is not treated as a refusal.
- **Status code**: the response is 201 when the payment row is newly created and 200 when an existing row, such as an unpaid card intent, was converted.
- **Mongoose documents**: the amount and currency are passed as explicit fields because spreading a hydrated Mongoose document copies nothing. Its schema paths are prototype getters.
- **Context**: `context` is the only identity parameter. It already carries the admin's identity, so there is no separate `authContext`.
