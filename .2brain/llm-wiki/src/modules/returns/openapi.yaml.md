---
source: src/modules/returns/openapi.yaml
source_sha256: a7df543c791ea0bb32cd192b8b994703854b06d4bb2251344d3e19e5a9b27ea4
context_sha256: 2a88736e3f167c159c4f844ecb84b950245555befd2e88bf24e18c9e7663c3bc
generated_at: 2026-12-19T12:07:19.592658+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the `returns` module (`returns — module contract`, version `0.1.0`). It defines the module's HTTP operations, its error codes and its contribution to the account data export. This includes the EU "withdrawal button", which is modelled as a return with `reason: withdrawal` and not as a separate endpoint.

## Key elements
- **`tags`**: a single `Returns` tag (family "After the sale").
- **`x-error-codes`**: a catalog of module-specific error codes, each with an HTTP status and description.
  - Mostly 422 validation codes: `RETURN_DEDUCTION_INVALID`, `RETURN_REMEDY_INVALID`, `RETURN_LINES_INVALID`, `RETURN_REFUND_ON_PROOF_INVALID`, `RETURN_PROOF_DATE_INVALID`, `RETURN_RESTOCK_INVALID`, `RETURN_CANCELLATION_INVALID`, `RETURN_STATEMENT_INVALID`.
  - Mostly 409 state-conflict codes: `RETURN_NOT_RECEIVABLE`, `RETURN_PROOF_ALREADY_RECORDED`, `RETURN_REFUND_OPENED_ON_PROOF`, `RETURN_REFUND_OPEN`, `RETURN_NOT_CLOSABLE`, `RETURN_NOT_CANCELABLE`, `RETURN_NOT_DECIDABLE`, `RETURN_ORDER_NOT_RETURNABLE`, `RETURN_NOTHING_TO_CANCEL`, `RETURN_WINDOW_CLOSED`.
- **`x-personal-data`**: the module's section of the `POST /account/export` response. A `returns` array of `ExportReturn` is found via `orderId` and is empty, never absent, when the account has no returns. The bundler adds it to `AccountExportResponse`.
- **`GET /returns`** (`listReturns`): a paginated list. Staff with `read:Return` see all returns, and other callers see returns on their own orders.
  - Filters: `orderId`, `status`, `reason`, `proofOfSending`.
  - Sorting: `sort` follows the JSON:API grammar, e.g. `-createdAt,status`.
  - Cache: `x-cache: private-no-cache`.
  - Responses: 200 `ReturnsResponse`, 401, 422.
- **`POST /returns`** (`createReturn`): opens a return, records a withdrawal, or cancels a remainder. It answers 201 with a `Return` and a `Location` header, and `Idempotency-Key` makes retries safe.
  - **Withdrawal:** after dispatch, a withdrawal is born `approved`. Before dispatch, it cancels the order and refunds the payment, and the `Return` is born `closed`.
  - **`kind: cancellation`:** cancels the remainder of one fulfillment order. It is born `closed`, and staff need `create:Refund` with `stepUp: critical`.
  - **Staff-opened returns:** staff with `update:Return` open returns for a buyer. These are born `approved`, and any waived policy is recorded in `policyExceptions`.
  - **Staff-recorded withdrawals:** staff can record a withdrawal the buyer stated outside the shop. This needs `requestedAt` and `statedVia` (`phone`, `email`, `letter` or `other`), and `statedVia` forces a fresh session. The buyer must not send either field (422).
  - **Error codes:** per-operation `x-error-codes` for 401, 409 and 422.
- **Referenced schemas**: `ReturnStatus`, `ReturnReason`, `ReturnSort`, `ReturnsResponse` and `ExportReturn` are referenced as `#/components/schemas/…`. Their definitions are not in the visible part of the file.

## Relationships
- **`shared/contracts/openapi.root.yaml`**: this module borrows shared building blocks from it through relative `$ref`s. These are the `PageParam`, `PageSizeParam` and `IdempotencyKeyHeader` parameters, the `Id` schema, and the `Unauthorized` and `ValidationError` responses. Security uses `bearerAuth`.
- The `x-personal-data` comment says a bundler merges the module's export section into `AccountExportResponse`.

## Notes
- The withdrawal button is not a separate endpoint. `Order.actions.withdraw` says whether the button is offered, and clients never count the days themselves.
- The error codes encode legal rules: Directive 2011/83/EU Art. 13(3) and Art. 16, and Directive 2019/771 Art. 14(1) on free guarantee remedies. They also cover the 2-year window for defects and wrong items.
- Removing the module removes its export section.
- `GET /returns/options` is mentioned in the description of `POST /returns`. It reports what each door would take and refund, and whether the caller may use `cancel`.
