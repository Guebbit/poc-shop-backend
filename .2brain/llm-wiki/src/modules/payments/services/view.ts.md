---
source: src/modules/payments/services/view.ts
source_sha256: 8aa060f4ac4c34acc908e16a625c7b277a138dae0b3d43346c6534c3e62f4de7
context_sha256: 1afda448d22f5b9ddb8641f0f8efc393881c26fdbdf01d8c7cc4e547565ad8db
generated_at: 2026-12-15T06:27:59.589931+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/view.ts

## Purpose
Read side of the payments service. It fetches payments (by order, by id, or a single refund), serializes them with the presenter, and attaches the `actions` object the caller is allowed to take. This is the same shape `orders` publishes as `OrderActions`, and here it is the contract's `PaymentActions`. It backs the order page's payment panel and the payment and refund read endpoints.

## Key elements
- `getForOrder(orderId, authContext?)` returns the payment behind an order with its `actions`, or a 404 via `paymentNotFound()`.
- `listForOrder(orderId, authContext?)` backs `GET /orders/{id}/payments`.
  - It reads the order first through `orderService.getForCaller`. If the caller cannot see the order, it returns a 404 with `orders.not-found`.
  - Otherwise it returns `{ items }`, which holds zero or one payment because an order has one payment row.
- `orderIdOf(paymentId)` returns the order id of a payment, or `undefined` if the payment is missing. It reads with no caller scope, so notices such as the staff notice for a refund with an unknown outcome can name the order.
- `getById(paymentId, authContext?)` returns one payment with `actions`. It is the address the `Location` header names after `POST /payments`. A missing payment and another customer's payment give the same 404.
- `getRefund(paymentId, refundId, authContext?)` returns one refund through its payment, with the same single 404 for a missing payment, a missing refund or another's payment.
- `refundOf(payment, refundId, authContext?)` finds one presented refund by id on an already loaded payment document. It looks the refund up by id so a racing request cannot substitute whichever refund is newest.
- `withActions(payment, order | undefined, authContext?)` returns the presented payment plus `actions`. The fields are:
  - `pay`
  - `sync`
  - `refund`
  - `settleRefundByHand` (a list of refund ids)
  - `cancelRefund` (a list of refund ids)
  - `syncRefunds`
  - `recordLateTransfer`
- `presentWithActions(payment, authContext?)` is the async variant used for the responses of writes (confirm, sync, intent). It reads the order through `orderService.getById`. The visible part of the file ends partway through this function.
- Private predicates behind the actions:
  - `isPayerWithCheckout` and `mayRefund` check the caller's permissions.
  - `mayPay`, `maySync` and `maySyncRefunds` decide the pay and sync actions.
  - `settleableByHand` and `cancelableRefunds` return the refund ids that may be settled or voided.

## Relationships
- **Repository and model:** it uses `paymentRepository` (`findByOrderId`, `findByIdScoped`) from `../repository`, and `PaymentDocument` from `../model`.
- **Scoping:** `callerScope` and `readsAllPayments` come from `./scope`. They limit a caller to their own payments and let admins see anyone's. `paymentNotFound` comes from `./errors`.
- **Presenter:** `presentPayment` in `../presenter` turns a document into the wire shape. It takes a flag from `readsAllPayments`, which controls the staff-only fields.
- **Domain:** `../domain` supplies these status sets, rules and refusals:
  - `CONFIRMABLE_PAYMENT_STATUSES`
  - `IN_FLIGHT_PAYMENT_STATUSES`
  - `REFUNDABLE_PAYMENT_STATUS`
  - `isHandRecorded`
  - `isLateTransfer`
  - `isOpenTransfer`
  - `mayBeSettledByHand`
  - `mayBeCanceled`
  - `refundRefusalOf`
- **Providers:** `resolvePaymentProvider()` from `../providers` tells `mayPay` whether a card provider exists, which decides whether an open transfer can be taken over by card.
- **Orders:** it imports `orderService` and `isPayable` from `@modules/orders`, plus the `OrderDocument` type. `isPayable` checks that the order can still reach `paid`.
- **Kernel:** it uses `holds` from `@kernel/ability` and `callerForSubject` from `@kernel/permissions` for permission checks.
- **Infrastructure:** `generateSuccess` and `generateReject` from `@infrastructure/http/response` build the responses, and `t` from `@infrastructure/i18n` supplies the 404 message.

## Notes
- **Permission keys:** `mayRefund` asks for `create:Refund` specifically, because a moderator holds exactly that key and a broader check would hide the action from them. `recordLateTransfer` requires `create:Payment`. `pay` and `sync` require that the caller is the payer, which means a matching `userId` and the `checkout:Cart` ability.
- **`pay` and `sync` are never both true:** `maySync` is deliberately narrower than the sync route. `IN_FLIGHT_PAYMENT_STATUSES` leaves out the awaiting-confirmation and declined states, whose next step is `pay`.
- **Order-dependent actions:** `pay` and `recordLateTransfer` need the order. When `order` is `undefined`, as on a list row or a `succeeded` payment, both are `false`.
- **Refund actions:** `refund` is false while `refundRefusalOf(payment)` returns a value, for example an open chargeback (`PAYMENT_DISPUTED`). `settleRefundByHand`, `cancelRefund` and `syncRefunds` need the payment status to equal `REFUNDABLE_PAYMENT_STATUS`. `syncRefunds` also needs a non-hand-recorded payment that has a `providerRef`.
- **Open transfers:** `pay` is allowed for an open transfer only if `resolvePaymentProvider()` returns a provider.
- **404 behavior:** the lookup functions return the same 404 for "missing" and "not yours", so a caller cannot tell the two apart.
