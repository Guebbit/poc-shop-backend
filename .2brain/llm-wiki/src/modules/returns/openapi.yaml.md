---
source: src/modules/returns/openapi.yaml
source_sha256: 72c122fcae2fa8333cb65b5b921a352bbdcd4d7645c6eeaff7a9d7ffdd830ce0
context_sha256: 0133a06ee522709269cd0dbffb67289e0c5c7214e38752505e1dee6a5b8b9e75
generated_at: 2026-12-14T14:02:26.396137+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `returns` module. It defines the HTTP surface for sending goods back, including the EU "withdraw from contract" button, which is a return with `reason: withdrawal` rather than a separate endpoint. It also defines the module's error codes and its section of the account data export.

## Key elements
- **`tags`**: a single `Returns` tag, in the `After the sale` family.
- **`x-error-codes`**: the module's error catalogue, each entry with an HTTP status (409 or 422) and a description. Examples:
  - Deduction and remedy rules: `RETURN_DEDUCTION_INVALID`, `RETURN_REMEDY_INVALID`, `RETURN_REFUND_ON_PROOF_INVALID`, `RETURN_REFUND_OPENED_ON_PROOF`.
  - State guards: `RETURN_NOT_RECEIVABLE`, `RETURN_NOT_CLOSABLE`, `RETURN_NOT_CANCELABLE`, `RETURN_NOT_DECIDABLE`, `RETURN_REFUND_OPEN`, `RETURN_PROOF_ALREADY_RECORDED`.
  - Input validation: `RETURN_LINES_INVALID`, `RETURN_RESTOCK_INVALID`, `RETURN_CANCELLATION_INVALID`, `RETURN_STATEMENT_INVALID`, `RETURN_PROOF_DATE_INVALID`.
  - Order and deadline checks: `RETURN_ORDER_NOT_RETURNABLE`, `RETURN_WINDOW_CLOSED`, `RETURN_NOTHING_TO_CANCEL`.
- **`x-personal-data`**: adds a `returns` array of `ExportReturn` to the `POST /account/export` response (`AccountExportResponse`). It covers every return on the account's own orders, found by `orderId`, and is empty rather than absent when there are none.
- **`GET /returns`** (`listReturns`): a paginated list. It uses `bearerAuth` and is cached `private-no-cache`.
  - Staff with `read:Return` see all returns. Other callers see only returns on their own orders.
  - Filters: `orderId`, `status`, `reason`, `proofOfSending`.
  - `sort` uses JSON:API syntax, for example `-createdAt,status`.
  - Returns `ReturnsResponse`, plus 401 and 422.
- **`POST /returns`** (`createReturn`): opens a return, a withdrawal, or a cancellation. It always answers with a `Return` (201, with `Location`).
  - Request body is `CreateReturnRequest`. The `Idempotency-Key` header is supported.
  - **`kind: return`** (the default):
    - If the goods have shipped, a withdrawal is born `approved`. Any other reason waits for staff.
    - Before dispatch, a withdrawal cancels the order and refunds it in full. The return is born `closed`.
    - Staff with `update:Return` can open a return on a buyer's behalf. It is born `approved`, and waived policy checks are recorded in `policyExceptions`.
    - Staff can record a withdrawal the buyer stated outside the shop, using `requestedAt` and `statedVia` (`phone`, `email`, `letter`, `other`).
  - **`kind: cancellation`**: cancels the remainder of one fulfillment order (`fulfillmentOrderId`). It is born `closed` and is followed by a refund.
  - Declared errors: 401 `REAUTH_REQUIRED`; 409 `IDEMPOTENCY_IN_FLIGHT`, `RETURN_NOTHING_TO_CANCEL`, `RETURN_ORDER_NOT_RETURNABLE`, `RETURN_WINDOW_CLOSED`; 422 `IDEMPOTENCY_KEY_MISMATCH`, `RETURN_CANCELLATION_INVALID`, `RETURN_LINES_INVALID`, `RETURN_STATEMENT_INVALID`, `RETURN_REMEDY_INVALID`.
- **Referenced schemas**: `ReturnStatus`, `ReturnReason`, `ReturnSort`, `ReturnsResponse`, `CreateReturnRequest` and `ExportReturn`. These are defined under `#/components/schemas`, and the visible portion does not show those definitions.

## Relationships
- It sits alongside `src/modules/returns/asyncapi.webhooks.yaml`, the same module's webhook contract. The visible portion of this file does not reference it directly.
- Its relationship to `src/modules/payments/authorization.yaml` is not visible in the shown content. The refund-related permissions and the step-up requirement (`create:Refund`, `stepUp: critical`) mentioned in `POST /returns` are described in prose only.

## Notes
- A withdrawal is not a separate endpoint. `Order.actions.withdraw` says whether the button is offered, and the client never counts the days.
- Staff-recorded withdrawals (any request with `statedVia`) require a fresh session. A staff cancellation also needs `create:Refund` with step-up. The buyer's own withdrawal never asks for a fresh session.
- The buyer must not send `requestedAt` or `statedVia`. The server sets them, and sending them gives a 422.
- `GET /returns/options` is referenced in the descriptions. It reports what each door would take and refund, and whether the caller may cancel.
- Errors for guarantee remedies cite Directive 2019/771 Art. 14(1) and Directive 2011/83/EU Art. 13(3). Deductions can't be taken on defective or wrong-item returns, nor after the refund has opened on proof of sending.
- Removing the module removes its `x-personal-data` section from the account export.
