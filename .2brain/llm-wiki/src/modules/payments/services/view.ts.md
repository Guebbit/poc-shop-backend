---
source: src/modules/payments/services/view.ts
source_sha256: e5b85a1bb7bdc388fa7921b57fe58035bff2bd17c8b29fc331ce7634e3dabc76
context_sha256: 01e95a2a15bb94ebebf789bd9e8edba2538dee45b84283da51ceabbf3b16c291
generated_at: 2026-12-19T11:59:03.615734+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/view.ts

## Purpose
Read side of the payments service. It loads payments, scoped to the caller, and presents them in wire shape. It attaches a per-caller `actions` object (the contract's `PaymentActions`), which tells the client what the caller may do next. This mirrors the `OrderActions` that `orders` publishes.

## Key elements
- **`getForOrder(orderId, authContext?)`**: returns the payment behind an order for the order page's payment panel. It returns a `paymentNotFound()` reject if there is none.
- **`listForOrder(orderId, authContext?)`**: backs `GET /orders/{id}/payments`. It reads the order first through the orders service (`orderService`). If the caller can't see the order, it returns a 404 (`orders.not-found`). Otherwise it returns `{ items }` holding zero or one payment, since an order has one payment row.
- **`orderIdOf(paymentId)`**: finds the order id of a payment with no caller scope. It is used for notices such as the staff notice for a refund whose outcome is unknown.
- **`getById(paymentId, authContext?)`**: returns one payment with its `actions`. A missing payment and another user's payment give the same 404.
- **`getRefund(paymentId, refundId, authContext?)`**: returns one refund addressed through its payment. A missing payment, a missing refund and another user's payment all give the same 404.
- **`refundOf(payment, refundId, authContext?)`**: finds a refund on an already-loaded payment by id, not by "newest". This avoids picking up a refund added by a racing request.
- **`withActions(payment, order, authContext?)`**: exported and builds the `Payment` wire object with `actions`:
  - `pay`
  - `sync`
  - `refund`
  - `settleRefundByHand` (a list of refund ids)
  - `cancelRefund` (a list of refund ids)
  - `syncRefunds`
  - `reconcile`
  - `recordLateTransfer`
- **Private permission helpers** (not exported):
  - `isPayerWithCheckout`
  - `mayRefund`
  - `mayPay`
  - `maySync`
  - `maySyncRefunds`
  - `settleableByHand`
  - `cancelableRefunds`

  The first two are described under Notes.
- A further helper, `presentWithActions`, is called by `getForOrder` and `getById`. Its definition falls outside the visible part of the file.

## Relationships
- **`../repository`** (`paymentRepository`): `findByOrderId` and `findByIdScoped`, both with `callerScope(authContext)` from `./scope`.
- **`./scope`**: `callerScope` limits what the repository returns. `readsAllPayments` decides whether staff-only fields are included when presenting.
- **`./errors`**: `paymentNotFound` supplies the shared 404.
- **`../presenter`**: `presentPayment(payment, readsAll)` produces the base wire shape and its `refunds`.
- **`../domain`**: status sets and predicates feed the action flags:
  - `CONFIRMABLE_PAYMENT_STATUSES`
  - `IN_FLIGHT_PAYMENT_STATUSES`
  - `REFUNDABLE_PAYMENT_STATUS`
  - `isReconcilable`
  - `isHandRecorded`
  - `isLateTransfer`
  - `isOpenTransfer`
  - `mayBeSettledByHand`
  - `mayBeCanceled`
  - `refundRefusalOf`
- **`../providers`**: `resolvePaymentProvider()` decides whether an open transfer can be taken over with a card.
- **`../model`**: `PaymentDocument` type.
- **`@modules/orders`**: `orderService` is used by `listForOrder` to read the order first. `isPayable` tells whether the order can still reach `paid`, and the `OrderDocument` type is used for the `order` parameter.
- **`@kernel/permissions` and `@kernel/ability`**: `callerForSubject` and `holds` perform the permission checks.
- **`@infrastructure/http/response`**: `generateSuccess` and `generateReject`.
- **`@infrastructure/i18n`**: `t` for the 404 message.
- **`src/modules/payments/controllers/post-payment-reconcile.ts`** is a graph neighbor. This file's visible code shows no direct interaction with it.

## Notes
- **Permissions**
  - `mayRefund` checks `create:Refund` by name. A moderator holds exactly that key, so asking for a broader permission would hide the action from them.
  - `isPayerWithCheckout` is false for an unproven caller, for another customer, and for a payment whose account was erased (`userId` missing). It also requires the `checkout` ability on `Cart`.
  - `reconcile` requires `update:Payment`.
  - `recordLateTransfer` requires `create:Payment`.
- **`pay` versus `sync`**
  - `pay` needs a confirmable payment, or an open transfer when a provider exists. It also needs an order that is still payable and a caller who is the payer.
  - `sync` is deliberately narrower than its route, so the two flags are never both true.
- **Where `order` is absent**
  - `order` can be `undefined`, for example on a list row or a `succeeded` payment. In that case `pay` and `recordLateTransfer` come out false.
- **`refund` action**
  - It is false when `refundRefusalOf(payment)` returns a refusal, such as an open chargeback (`PAYMENT_DISPUTED`).
- **Refund id lists**
  - `cancelRefund`'s set is `settleRefundByHand`'s set less the refunds that settled and then came back.
  - Both lists are empty unless the payment has the refundable status.
- **`syncRefunds`**
  - It requires a provider reference and a payment that was not recorded by hand.
