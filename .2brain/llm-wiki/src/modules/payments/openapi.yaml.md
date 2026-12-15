---
source: src/modules/payments/openapi.yaml
source_sha256: 99b2939e0f9fba9f188633913a3b928751d4ff2862c34b3def2410ed3499b901
context_sha256: 0886c04a217c57a1511b6353a84a281692d5f92303ed3d1fb8f713eedcb2cd0f
generated_at: 2026-12-14T13:40:14.701025+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the payments module (`payments — module contract`, version `0.1.0`). It declares the module's `Payments` tag, its error codes, its section of the account data export, and its HTTP operations. Shared parameters, responses and schemas are pulled in by `$ref` from a shared root contract file outside the module.

## Key elements
- **`tags`**: a single `Payments` tag (family `Buying`) covering payment intents, confirmation, offline payments and refunds.
- **`x-error-codes`**: module-level error codes, each with an HTTP status and description.
  - Status 409: `PAYMENT_DECLINED`, `PAYMENT_IN_FLIGHT`, `PAYMENT_NOT_CONFIRMABLE`, `PAYMENT_NOT_REFUNDABLE`, `PAYMENT_DISPUTED`, `PAYMENT_ORDER_NOT_PAYABLE`, `PAYMENT_REFUND_NOT_OPEN`, `PAYMENT_REFUND_IN_FLIGHT`, `PAYMENT_CARD_NOT_AVAILABLE`.
  - Status 422: `PAYMENT_REFUND_EXCEEDS_REMAINING`.
- **`x-personal-data.payments`**: an array of `ExportPayment`. The bundler adds it to `AccountExportResponse` for `POST /account/export`, so removing the module removes the section.
- **`GET /payments/methods`** (`listPaymentMethods`): public (`security: []`) and cached for 60 seconds. It lists the methods the deployment offers. `card` appears only if a card provider is configured. `bank_transfer` appears only if the beneficiary and IBAN are configured. The list can be empty.
- **`GET /payments`** (`listPayments`): staff list, newest first, needing `display:Payment`.
  - It is paged and sortable.
  - Filters: `displayStatus`, `method`, `provider`, created and received date ranges, amount range, `orderId`, `disputed`, `reference`, and `transferReference`.
  - `transferReference` takes an RF creditor reference. It is normalised, and an invalid code returns an empty page rather than an error.
  - Rows carry the order's `orderNumber` and `email`, per-caller `actions`, and provider references. Those references are never shown to payers.
- **`POST /payments`** (`createPayment`): needs `checkout:Cart`. It turns one of the caller's `pending` orders into a payment intent, with the amount taken from the order's lines.
  - It returns 201 for a new intent and 200 when it refreshes an existing one.
  - It can also return 401, 403, 404, 409, 422 and 429. Its declared 409 codes are `PAYMENT_CARD_NOT_AVAILABLE`, `PAYMENT_IN_FLIGHT` and `PAYMENT_ORDER_NOT_PAYABLE`.
- **`POST /payments/search`** (`searchPayments`): the same as `GET /payments`, with filters in a JSON body (`SearchPaymentsRequest`). It is marked `x-alias-of: listPayments`.
- **Schemas referenced locally**: `PaymentMethodsResponse`, `PaymentsResponse`, `Payment`, `CreatePaymentRequest`, `SearchPaymentsRequest`, `PaymentSort`, `PaymentDisplayStatus`, `PaymentMethodKind`, `ExportPayment`.

## Relationships
- Refund and dispute error codes (`PAYMENT_REFUND_*`, `PAYMENT_DISPUTED`) suggest provider flows of the kind `asyncapi.webhooks.yaml` sits alongside. The visible part of this file doesn't reference that file directly.
- Permission strings used in `security` (`display:Payment`, `checkout:Cart`) are authorization scopes. They are presumably defined in `authorization.yaml`, but the visible part of this file doesn't confirm it.

## Notes
- Operation-level `x-error-codes` lists which of the module's codes each status can carry, for example `'401': [REAUTH_REQUIRED]`.
- `POST /payments` deliberately takes no `Idempotency-Key`. Asking again refreshes the same intent, since there is one payment per order, and a stored replay would return an old `clientSecret`.
- `POST /payments` and `POST /payments/{id}/sync` share one hourly rate limit per account (`paymentIntentLimiter`).
- `actions.pay` is always false on staff list rows. Paying is the payer's own step, and payers read their own payments through `GET /orders/{id}/payments`.
