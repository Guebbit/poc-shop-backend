---
source: src/modules/stock-alerts/tests/contract/api.contract.test.ts
source_sha256: 2fbab63ee1b93bcda0af36b6b27a033094f82c5f1b24db82a72a65f1f06cd4cc
context_sha256: a7bf147cd5cd1ae79b0deb17125376e0a9d2f80a0176af48bad2214d8601ea5f
generated_at: 2026-12-14T14:20:17.317000+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/tests/contract/api.contract.test.ts

## Purpose
HTTP-level contract tests for the `/stock-alerts` routes. Every route answers with the same `StockAlertsResponseEnvelope`, and these tests make sure each declared branch (200, 401, 404, 409) is actually reached over HTTP and checked against the spec. Wiring to the inventory signal is covered elsewhere, in `src/modules/stock-alerts/tests/integration/stock-alerts.test.ts`.

## Key elements
- `setupTestDb()` is called once at module level to prepare the test database.
- `soldOut()` is a local helper that creates a product with `onHand: 0` and returns its `_id` as a string. A sold-out product is the only kind a request can be made for.
- `describe('GET /stock-alerts')` covers two cases. A caller with no open request gets 200 and empty `items`. A caller with one gets 200 and `items` matching `[{ productId }]`.
- `describe('POST /stock-alerts')` covers these cases:
  - Posting twice for the same sold-out product returns 200 both times, and the second response has exactly one item.
  - An uppercased product id is treated as the same product.
  - A product with `onHand: 5` returns 409 with code `STOCK_ALERT_PRODUCT_BUYABLE`.
  - A nonexistent product (`MISSING_ID`) returns 404.
  - A malformed or missing `productId` returns 422.
  - A POST to `/stock-alerts/{id}` returns 405 with `Allow: DELETE, OPTIONS`.
- `describe('DELETE /stock-alerts/{productId}')` covers two cases. Cancelling the caller's own request returns 200 with empty `items`. Cancelling a request the caller does not hold returns 404.

## Relationships
- `@tests/contract` is imported for its side effects. Per the file header, it checks responses against the spec.
- `tests/support/setup-test-db.ts` supplies `setupTestDb`.
- `tests/support/http.ts` supplies `api()` (the request builder) and `authenticateAsRole('customer')` (returns the `bearer` token used for the `Authorization` header).
- `src/modules/products/tests/factories.ts` supplies `createProduct`, used to build sold-out and in-stock products.
- `tests/support/ids.ts` supplies `MISSING_ID`, a well-formed id for a nonexistent resource.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- Every test authenticates as a `customer`. No test in this file sends an unauthenticated request, even though the header mentions 401 as a declared branch.
- The capitals test first asserts that `productId.toUpperCase()` differs from the original. A letterless id would pass unchanged and prove nothing.
- Some tests also assert the 422 and 405 behaviors, which the header's list of branches does not mention.
