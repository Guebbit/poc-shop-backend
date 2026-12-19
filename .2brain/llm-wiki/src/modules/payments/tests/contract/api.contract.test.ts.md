---
source: src/modules/payments/tests/contract/api.contract.test.ts
generated_at: 2026-12-19T11:59:24.675211+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/contract/api.contract.test.ts

## Purpose
HTTP-level contract tests for the `/payments` routes. Every route requires authentication, and all but the reference lookup answer a `PaymentEnvelope` (the reference lookup answers an `Order`). The suite checks that each contract branch is reached over HTTP: the 201 intent, the 200 confirm, the three distinguishable 409s and the 404s. The money rules are tested in the unit suite, not here.

## Key elements
- **`setupTestDb()`**: sets up the test database for the suite.
- **`GOOD_METHOD` / `DECLINE_METHOD`**: the literals `pm_card_visa` and `pm_card_declined`. They are deliberately not imported from the fake PSP, so renaming the double's values can't pass silently.
- **`authenticateWithOrder()`**: logs in a customer and creates a product (price 10.00) and a pending order of quantity 2. It returns `{ bearer, order }`.
- **`authenticateWithIntent()`**: calls `POST /payments` and returns `{ bearer, order, paymentId }`. It throws if the response isn't 201.
- **`transferOrderOf()`**: opens a `bank_transfer` order through the `transferOrder` factory (imported as `openTransferOrder`). It returns `{ order, reference, customerBearer }`, where `reference` is the RF reference.
- **`paidOrder()`**: creates an intent, confirms it with `GOOD_METHOD`, and throws unless the result is 200 and `succeeded`. Refund tests start from this fixture.
- **`disputeEvent(providerRef, over)`**: builds a chargeback dispute webhook payload (`dp_contract`, `needs_response`, amount 20.00 EUR). `over` overrides fields of the `dispute` object.
- **Test groups visible in this excerpt**:
  - `GET /payments/methods`: works unauthenticated and lists `card`.
  - `with no card payment provider configured` (`NODE_PAYMENT_PROVIDER` unset):
    - `card` is absent from the methods list.
    - `POST /payments` answers 409 `PAYMENT_CARD_NOT_AVAILABLE` and creates no payment.
    - The `/payments/webhook/fake` route still answers 204 for a signed body.
  - `POST /payments`:
    - A fresh intent returns 201 with `status: requires_confirmation`, amount `20.00` and the `actions` flags (only `pay` is true).
    - A repeat request returns 200 with the same id and no `Location` header. The first response has `Location: /payments/{id}`.
    - `providerRef` is never exposed, and `clientSecret` appears only in the intent response, not in `GET /orders/{id}/payments`.
    - A missing order returns 404 and an invalid body returns 422.
  - `POST /payments/{id}/confirm`: a successful charge returns 200 `succeeded` with all `actions` false. A declined card returns 409 `PAYMENT_DECLINED`. The 404 case begins in this excerpt.

## Relationships
- **Test helpers** (`@tests/http`, `@tests/setup-test-db`, `@tests/environment`, `@tests/ids`, `@tests/contract`): provide the `api()` client, authentication helpers (`authenticateAs`, `authenticateAsRole`, `staleBearerFor`), DB setup, env overrides (`setEnvironment`) and `MISSING_ID`.
- **Factories** (`src/modules/users/tests/factories.ts`, `src/modules/products/tests/factories.ts`, `src/modules/orders/tests/factories.ts`, `src/modules/payments/tests/factories.ts`): build users, products and orders, and open transfer orders.
- **`src/modules/payments/providers/index.ts`**: supplies `signWebhookPayload` and `WEBHOOK_SIGNATURE_HEADER` for signed webhook requests.
- **`src/modules/payments/providers/webhook-signature.ts`**: the module that defines webhook signing, which the provider exports above rely on.
- **`src/modules/payments/providers/registry.ts`**: supplies `registerPaymentProvider`, imported for test use.
- **`scenarios/support/doubles/payments/fake.ts`**: supplies the fake provider and its controls (`fakePaymentProvider`, `setFakeOutcome`, `setFakeRefundFailure`, `addFakeExternalRefund`).
- **`src/modules/payments/repository.ts`**: `paymentRepository.findByOrderId` checks that no payment was created.
- **`src/modules/inventory/index.ts`**: `inventoryService` is imported.
- **`src/kernel/events.ts` / `src/kernel/outbox.ts`**: `onDomainEvent` and `settleOutboxNudges` are imported.
- **`src/modules/orders/index.ts`**: `ORDER_STATUS_CHANGED` is imported.
- **`src/types/index.ts`**: `PaymentAttentionKind` is imported from `@types`.

## Notes
- Test inputs are intentionally written as literals taken from the provider's published behavior, not from the code under test.
- The `actions` object (`pay`, `sync`, `refund`, `settleRefundByHand`, `cancelRefund`, `syncRefunds`, `reconcile`, `recordLateTransfer`) is asserted exactly, so adding or removing a flag breaks these tests.
- The 201 and 200 split on `POST /payments` follows RFC 9110 §15.3.2. Only a newly created payment gets 201 and a `Location` header.
- The webhook route is chosen by its path (`/payments/webhook/fake`), not by the env setting.
