---
source: src/modules/payments/openapi.yaml
generated_at: 2026-12-19T11:54:47.598712+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the payments module (version `0.1.0`). It describes the module's HTTP operations, its error codes, and its section of the account data export. All operations are filed under the `Payments` tag (family `Buying`): payment intents, confirmation, offline payments and refunds.

## Key elements
- **`tags`**: declares `Payments` with `x-family: Buying`.
- **`x-error-codes`** (top level): the module's error catalogue, each entry with an HTTP status and a description.
  - 409 codes: `PAYMENT_DECLINED`, `PAYMENT_IN_FLIGHT`, `PAYMENT_NOT_CONFIRMABLE`, `PAYMENT_NOT_REFUNDABLE`, `PAYMENT_DISPUTED`, `PAYMENT_ORDER_NOT_PAYABLE`, `PAYMENT_REFUND_NOT_OPEN`, `PAYMENT_REFUND_IN_FLIGHT`, `PAYMENT_NOT_RECONCILABLE`, `PAYMENT_CARD_NOT_AVAILABLE`.
  - 422 code: `PAYMENT_REFUND_EXCEEDS_REMAINING`.
- **`x-personal-data.payments`**: an array of `ExportPayment`. The bundler adds it to `AccountExportResponse` (from `POST /account/export`), so removing the module removes the section.
- **`GET /payments/methods`** (`listPaymentMethods`): public (`security: []`) and unpaged. It lists the methods the deployment offers, with `x-cache: "max-age: 60"`.
  - `card` appears only when a card provider is configured.
  - `bank_transfer` appears only once its beneficiary and IBAN are configured.
  - With neither, the list is empty.
- **`GET /payments`** (`listPayments`): staff list of all payments, newest first. It needs the `display:Payment` scope and uses `x-cache: private-no-cache`.
  - Paging and sorting use `PageParam`, `PageSizeParam` and `sort` (`PaymentSort`).
  - Filters: `displayStatus`, `method`, `provider`, `createdFrom`/`createdTo`, `receivedFrom`/`receivedTo` (offline payments), `amountMin`/`amountMax`, `orderId`, `disputed`, `reference`, and `transferReference`.
  - `transferReference` is an RF creditor reference. It is matched in canonical form, and an invalid code returns an empty page rather than an error.
  - Rows carry `orderNumber`, `email`, and per-caller `actions`. `actions.pay` is always false on list rows.
  - Provider references (`providerRef`, `providerRefundRef`) and a failed refund's `failureReason` are exposed only here.
  - Responses: 200, 401, 403, 422.
- **`POST /payments`** (`createPayment`): needs the `checkout:Cart` scope. It freezes one of the caller's `pending` orders into a payment intent, with the amount taken from the order's lines.
  - A repeat call refreshes the same intent and returns 200. A new intent returns 201 with a `Location` header.
  - It declares 409 codes `PAYMENT_CARD_NOT_AVAILABLE`, `PAYMENT_IN_FLIGHT` and `PAYMENT_ORDER_NOT_PAYABLE`, plus 401 `REAUTH_REQUIRED`.
  - It is rate-limited (429) by `paymentIntentLimiter`, whose hourly budget is shared with `POST /payments/{id}/sync`.
- **`POST /payments/search`** (`searchPayments`): the same as `GET /payments`, with filters in a JSON body (`SearchPaymentsRequest`). Marked `x-alias-of: listPayments`.
- **Schemas referenced** (defined under `components/schemas`): `PaymentMethodsResponse`, `PaymentsResponse`, `Payment`, `CreatePaymentRequest`, `SearchPaymentsRequest`, `PaymentSort`, `PaymentDisplayStatus`, `PaymentMethodKind`, `ExportPayment`.

## Relationships
- It has no graph neighbors.
- The descriptions mention other endpoints: `GET /orders/{id}/payments` (the payer's own view), `GET /delivery/methods`, `POST /payments/{id}/sync` and `POST /account/export`.
- Row data is composed from `orders`.

## Notes
- `POST /payments` deliberately needs no `Idempotency-Key`. A stored replay would return the first answer's `clientSecret`.
- Two payment status vocabularies exist. The staff list filters on `displayStatus`, a label that the server maps to the stored fields behind it.
- Clients should read the `actions` field, not infer `refund` from status.
- `x-error-codes` can also appear per operation, mapping a status code to a list of codes.
- Shared parameters, schemas, headers and responses (paging, `Id`, `NonNegativeDecimalAmount`, `Location`, and the standard error responses) are pulled in by `$ref` from `../../../shared/contracts/openapi.root.yaml`.
