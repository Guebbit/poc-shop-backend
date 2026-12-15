---
source: src/modules/stats/tests/contract/api.contract.test.ts
source_sha256: 81983e02630bf9e1e60ad26f80e179acc4b6d545c782aa9a8a0b4114bec31a35
context_sha256: a7bf147cd5cd1ae79b0deb17125376e0a9d2f80a0176af48bad2214d8601ea5f
generated_at: 2026-12-14T14:18:53.752279+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stats/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/stats` HTTP endpoints. They check that every read endpoint answers successfully for an administrator, that a manager can read sales numbers, and that periods the rules refuse return 422. The file also covers a few edge behaviours: non-id product paths, id casing, and cache headers.

## Key elements
- `PERIOD` — a valid date range (`from=2026-03-01&to=2026-03-31`) reused by all reads.
- `READS` — the list of all read URLs with the query each needs: `/stats/sales`, `/stats/products`, `/stats/products/:id`, `/stats/categories`, `/stats/payments`, `/stats/operations`, `/stats/customers`, `/stats/pipeline`.
- `GET /stats/*` suite:
  - `it.each(READS)` — each URL returns 200 for an admin. The product-detail read uses `MISSING_ID`.
  - Manager can read `/stats/sales` (200).
  - `/stats/products/not-an-id` returns 404.
  - A product id given in capitals returns 200, and `body.productId` is printed in the stored (lowercase) spelling. The test creates a real product with `createProduct()`.
  - Sales responses must have `cache-control` matching `private|no-store` and not `public|s-maxage`.
  - Invalid periods on `/stats/sales` return 422: out-of-order, invalid day (`2026-02-30`), too long, and too many buckets (`interval=day` over a long range).
  - A missing period, or an unknown query field (`colour=blue`), returns 422.

## Relationships
- `@tests/contract` (a side-effect import, from `tests/support/contract.ts`) is the contract-validation setup. The title says every read answers its schema, so this is presumably where responses are checked against it. The test bodies assert only status codes, headers and `productId`.
- `tests/support/setup-test-db.ts` — `setupTestDb()` prepares the test database for the suite.
- `tests/support/http.ts` — provides `api()` (the request client), `authenticateAs('admin')` and `authenticateAsRole('manager')`, which return a `bearer` token used in the `Authorization` header.
- `tests/support/ids.ts` — supplies `MISSING_ID`, a well-formed id that matches no product.
- `src/modules/products/tests/factories.ts` — `createProduct()` creates the product for the id-casing test.
- `tests/support/api.ts` — listed as a neighbour but not imported directly here.

## Notes
- The header comment says a customer must not be able to read, but no test in this file exercises a customer.
- The 422 test titles show the whole query string (`answers 422 for %s`). The second tuple element (`'out-of-order'`, etc.) is a label that the callback never receives, so it does not appear in the title.
- The id-casing test first asserts that the uppercased id differs from the original. This guards against ids with no letters, which would prove nothing.
- The "422 names the rule" claim in the header is not asserted. Only the status is checked.
