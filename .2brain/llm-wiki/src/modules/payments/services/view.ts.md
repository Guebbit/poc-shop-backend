---
source: src/modules/payments/services/view.ts
generated_at: 2026-12-14T13:44:01.658390+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/view.ts

## Purpose
Read side of the payments service. It fetches payments (by order, by id, or a single refund), serializes them through the presenter, and attaches an `actions` object (`PaymentActions`) saying what the calling user may do next. This is the same pattern `orders` uses for `OrderActions`. The file's own doc says it serves the order page's payment panel.

## Key elements
- `getForOrder(orderId, authContext?)` returns the payment behind an order, with actions, or the payment-not-found reject.
- `listForOrder(orderId, authContext?)` backs `GET /orders/{id}/payments`. It reads the order first through `orderService.getForCaller` and returns a 404 (the `orders.not-found` message) if the caller can't see it. Otherwise it returns `{ items }` holding zero or one payment.
- `getById(paymentId, authContext?)` returns one payment by its own id, the address named in `Location` after `POST /payments`. A missing payment and another user's payment give the same 404.
- `getRefund(paymentId, refundId, authContext?)` returns one refund through its payment. A missing payment, a missing refund and someone else's payment all give the same 404.
- `refundOf(payment, refundId, authContext?)` finds a refund by id on an already-loaded payment. It looks it up by id so that a racing request can't make it return the newest refund instead.
- `orderIdOf(paymentId)` returns the order id of a payment with no caller scope, or `undefined`. It is meant for notices such as the staff notice for a refund whose outcome is unknown.
- `withActions(payment, order, authContext?)` is synchronous. It returns the presented payment plus `actions`: `pay`, `sync`, `refund`, `settleRefundByHand`, `cancelRefund`, `syncRefunds` and `recordLateTransfer`.
- `presentWithActions(payment, authContext?)` is the async variant used for the response of a write that moved a payment (confirm, sync, intent). It reads the order through `orderService.getById`, scoped by `orderService.callerScope`, for `pay` alone. The visible content cuts off partway through this function.
- Private permission and state predicates that feed the actions:
  - `isPayerWithCheckout`: the caller owns the payment and holds `checkout` on `Cart`.
  - `mayRefund`: the caller holds `create:Refund`.
  - `mayPay`: the status is confirmable, or the payment is an open transfer and a provider is resolvable. The order must also be payable and the caller must be the payer.
  - `maySync`: the status is in flight, the payment is not hand-recorded, and the caller is the payer.
  - `maySyncRefunds`: the caller may refund, the payment status is the refundable one, the payment is not hand-recorded, and it has a `providerRef`.
  - `settleableByHand` and `cancelableRefunds`: lists of refund ids, filtered through `mayBeSettledByHand` and `mayBeCanceled`.

## Relationships
- **`src/modules/payments/repository.ts`** (`paymentRepository`): `findByOrderId` and `findByIdScoped` do the reads, scoped by `callerScope(authContext)`.
- **`./scope`** and **`./errors`** (sibling files, not in the neighbor list): `callerScope` and `readsAllPayments` control visibility and the staff-only fields. `paymentNotFound` builds the 404.
- **`src/modules/payments/presenter.ts`**: `presentPayment(payment, readsAll)` produces the wire shape, and `withActions` extends it.
- **`src/modules/payments/domain/index.ts`** and **`src/modules/payments/domain/lifecycle.ts`**: status sets (`CONFIRMABLE_PAYMENT_STATUSES`, `IN_FLIGHT_PAYMENT_STATUSES`, `REFUNDABLE_PAYMENT_STATUS`) and predicates (`isHandRecorded`, `isLateTransfer`, `isOpenTransfer`, `mayBeSettledByHand`, `mayBeCanceled`, `refundRefusalOf`) decide which actions are allowed.
- **`src/modules/payments/providers/index.ts`**: `resolvePaymentProvider()` is called in `mayPay` to check that a provider exists before an open transfer can be taken over with a card.
- **`src/modules/payments/model.ts`**: supplies the `PaymentDocument` type.
- **`src/modules/orders/index.ts`**, **`src/modules/orders/model.ts`**, **`src/modules/orders/services/index.ts`** and **`src/modules/orders/domain/lifecycle.ts`**: `orderService` (`getForCaller`, `getById`, `callerScope`), `isPayable` and the `OrderDocument` type. The order's visibility and status gate `pay` and `recordLateTransfer`.
- **`src/kernel/permissions.ts`** and **`src/kernel/ability.ts`**: `callerForSubject(authContext, 'Payment')` combined with `holds(...)` for the `checkout:Cart`, `create:Refund` and `create:Payment` checks.
- **`src/infrastructure/http/response.ts`**: `generateSuccess` and `generateReject`.
- **`src/infrastructure/i18n/index.ts`** and **`src/infrastructure/i18n/context.ts`**: the `t` translation function, used for the `orders.not-found` message.

## Notes
- Without an order, `pay` and `recordLateTransfer` are false. That is the case for list rows and for payments that can't be payable.
- `pay` and `sync` are never both true. `maySync` is deliberately narrower than the sync route so that they don't overlap.
- `refund` requires `create:Refund` and `refundRefusalOf(payment) === undefined`, so an open chargeback hides it.
- `mayRefund` checks the exact `create:Refund` key, not something broader. A moderator holds exactly that key, so a broader check would have hidden the action from them.
- An order has one payment row, so `listForOrder` returns at most one item.
- Payments with no `userId`, such as those whose account was erased, never count as the caller's own payment.
- `settleRefundByHand` and `cancelRefund` return refund ids, unlike the other actions, which are booleans.
