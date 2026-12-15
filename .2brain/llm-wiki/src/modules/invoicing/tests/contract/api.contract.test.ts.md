---
source: src/modules/invoicing/tests/contract/api.contract.test.ts
source_sha256: 6e197bf197698057f0eda9abe7bce047f2c0af71b3ffee2f7d30245bc4898f55
context_sha256: 3412bd621cd8607a7cf88035cb3a20ffd2fae4947195ab76c9a1d887442b227c
generated_at: 2026-12-14T12:49:26.090199+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the invoicing routes under `/orders/{id}`: the invoice PDF, the credit-note list and a single credit note's PDF. Each declared response branch is made reachable over HTTP and checked against the API spec. Ownership scope, the busy queue (503) and the number series are deliberately left to `tests/integration/`.

## Key elements
- `import '@tests/contract'`: side-effect import that sets up the spec-contract checking for the HTTP calls.
- `jest.mock('@modules/browser', ...)`: replaces `renderHtmlToPdf` with a stub that resolves to `Buffer.from('pdf')`, because the test environment has no real Chromium.
- `setupTestDb()`: sets up the test database.
- `afterEach(emptyFileSandbox)`: clears files left in the sandbox, since a downloaded invoice is stored on first render.
- `customerWithOrder()`: helper that signs in as a `'user'`, creates a product and an unpaid order with one item, and returns `{ bearer, orderId }`.
- Test cases:
  - `GET /orders/{id}/invoice`:
    - An unpaid order returns 404 with error code `ORDER_INVOICE_NOT_ISSUED`.
    - After `markPaid`, the endpoint returns 200 with a `application/pdf` content type.
  - `GET /orders/{id}/credit-notes`: an order that was never refunded returns 200 with `{ items: [] }`.
  - `GET /orders/{id}/credit-notes/{creditNoteId}`: a nonexistent credit note (`MISSING_ID`) returns 404.

## Relationships
- `tests/support/*` (`contract`, `http`, `setup-test-db`, `file-sandbox`, `eventually`, `ids`): provide the contract checking, the `api()` and `authenticateAs()` helpers, DB setup, sandbox cleanup, polling and the `MISSING_ID` constant. The `api.ts` neighbor is listed in the graph, but this file doesn't import it directly.
- `@modules/orders/friends/payments` (`markPaid`): marks the order paid, which triggers invoice creation.
- `@modules/orders/tests/factories` (`createOrder`, `toOrderItem`) and `@modules/products/tests/factories` (`createProduct`): build the test order data.
- `src/modules/orders/services/status.ts` is a graph neighbor, but this file doesn't use it directly.

## Notes
- The invoice is frozen by a fire-and-forget listener after payment. The paid-order test therefore polls with `eventually` until the endpoint returns 200 before asserting.
- The credit-note detail test only asserts the 404 status. It doesn't check the error code, and there is no success-case test for a credit note's PDF.
