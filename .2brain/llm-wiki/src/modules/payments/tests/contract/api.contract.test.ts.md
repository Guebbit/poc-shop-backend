---
source: src/modules/payments/tests/contract/api.contract.test.ts
source_sha256: dec37c4d2449fd5fe296ed903e4b3442dbdf69ea59445a67817d65f83816c901
context_sha256: cdfbec9bf97bf0933521beadaa9a463c2932d05b85c821d617929853a540dd30
generated_at: 2026-12-14T13:44:20.831226+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/contract/api.contract.test.ts

## Purpose
HTTP-level contract tests for the `/payments` routes. Every route requires authentication, and all but the reference lookup answer a `PaymentEnvelope` (the reference lookup answers an `Order`). The tests check that each contract branch is reached over HTTP: the 201 intent, the 200 confirm, the three distinguishable 409s and the 404s. The money rules are tested in the unit suite, not here.

## Key elements
- **`GOOD_METHOD` / `DECLINE_METHOD`**: the literals `pm_card_visa` and `pm_card_declined`. They are deliberately not imported from the fake PSP, so a rename in the double can't silently make the tests meaningless.
- **`authenticateWithOrder()`**: logs in a customer with one pending order (a product at 10.00, quantity 2) and returns `{ bearer, order }`.
- **`authenticateWithIntent()`**: extends the above by calling `POST /payments`. It throws a descriptive setup error unless the response is 201, and returns `{ bearer, order, paymentId }`.
- **`transferOrderOf()`**: opens a pending `bank_transfer` order through `openTransferOrder` from `../factories`. It returns the order, its RF reference and the customer's bearer.
- **`paidOrder()`**: the fixture for refund tests. It creates an intent and confirms it over HTTP with `GOOD_METHOD`, and throws unless the confirm returns 200 with status `succeeded`.
- **`disputeEvent(providerRef, over)`**: builds a chargeback dispute delivery payload from literals.
- **Test groups visible in this excerpt**:
  - `GET /payments/methods`: public, and lists `card`.
  - "with no card payment provider configured": with `NODE_PAYMENT_PROVIDER` unset, `card` is not listed. `POST /payments` answers 409 `PAYMENT_CARD_NOT_AVAILABLE` and creates no payment. A signed webhook to `/payments/webhook/fake` still returns 204.
  - `POST /payments`: covers the 201 intent and its `actions` flags. It also covers 200 with no `Location` on a repeat request, `providerRef` never being exposed, `clientSecret` appearing only on the intent response, 404 for a missing order and 422 for an invalid body.
  - `POST /payments/{id}/confirm`: covers a successful charge, 409 `PAYMENT_DECLINED` and a missing payment. Further cases follow in the file.

## Relationships
- **`tests/support/api.ts`** (imported as `@tests/http`): supplies `api`, `authenticateAs`, `authenticateAsRole` and `staleBearerFor`.
- **`src/modules/users/tests/factories.ts`, `src/modules/products/tests/factories.ts` and `src/modules/orders/tests/factories.ts`**: create the users, products and orders that the tests need.
- **`src/modules/payments/tests/factories.ts`**: the `../factories` import, which supplies `transferOrder`.
- **`src/modules/payments/providers/index.ts` and `src/modules/payments/providers/webhook-signature.ts`**: `signWebhookPayload` and `WEBHOOK_SIGNATURE_HEADER` sign webhook requests.
- **`src/modules/payments/providers/registry.ts`**: imports `registerPaymentProvider`.
- **`scenarios/support/doubles/payments/fake.ts`**: the fake provider and its controls (`fakePaymentProvider`, `setFakeOutcome`, `setFakeRefundFailure`, `addFakeExternalRefund`).
- **`src/modules/payments/repository.ts`**: `paymentRepository`'s `findByOrderId` checks that no payment row was opened.
- **`src/modules/inventory/index.ts` and `src/modules/inventory/services/index.ts`**: the file imports `inventoryService` from `@modules/inventory`.
- **`src/modules/orders/index.ts`**: imports `ORDER_STATUS_CHANGED`.
- **`src/kernel/events.ts` and `src/kernel/outbox.ts`**: import `onDomainEvent` and `settleOutboxNudges`.

## Notes
- `setupTestDb()` runs at module scope, and `@tests/contract` is imported for its side effects.
- The environment is changed with `setEnvironment`. The "no card provider" group relies on this in `beforeEach`.
- A webhook is routed by its path (`/payments/webhook/{provider}`), not by the environment setting.
- Setup helpers throw on an unexpected status, so a broken fixture reads as a setup failure rather than a contract failure.
- The `actions` object (`pay`, `sync`, `refund`, `settleRefundByHand`, `cancelRefund`, `syncRefunds`, `recordLateTransfer`) is asserted exactly with `toEqual`.
