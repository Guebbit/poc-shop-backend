---
source: src/modules/inventory/tests/contract/api.contract.test.ts
source_sha256: 81d55275bd9002034cf47a4b59bd93bb2aa09fb874308b26ad3f6248ae9403a3
context_sha256: 09e679264923b345108fae4970310cda0d5c9f7bd8f1563f405b0dcf859b1f9b
generated_at: 2026-12-14T12:41:40.272640+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/contract/api.contract.test.ts

## Purpose
HTTP-level contract tests for the `/inventory` API. Each test pins one contract branch reached over HTTP: the two reads (levels, movements), the two write transitions (receive, adjust) with their 200/404/409/422 outcomes, the reservation sweep, and the 401/403 checks that keep stock counters away from customers. The transitions' own business rules are covered in the unit suite, not here.

## Key elements
- `setupTestDb()` — called at module level to prepare the test database.
- `describe('GET /inventory/levels')` — checks the three counters (`onHand`, `reserved`, `available`) and pagination `meta`. Also covers `lowOnly=true` filtering and `page`/`pageSize` paging. One test checks that a level whose `backorderLimit` was never written is reported as `0` (closed), not as "no cap".
- `describe('GET /inventory/levels/{productId}')` — reads one product's counters. An unknown id and a malformed id both return 404.
- `describe('GET /inventory/movements')` — covers an empty ledger, paging, and filtering by `productId` and `reason`. The paging test asserts that `totalItems` counts all matches rather than just the page. It also checks that rows carry `onHandDelta` and `reservedDelta`.
- `describe('POST /inventory/levels/{productId}/receive')` — covers the 200 response with post-delivery counters, 404 for an unknown product, and 422 for `quantity: 0`.
- `describe('POST /inventory/levels/{productId}/adjust')` — covers a negative correction (200). It also covers 409 with `INVENTORY_BELOW_RESERVED` when the correction goes below what is reserved. A `delta: 0` returns 422 `VALIDATION_ERROR` with `details.field` set to `delta`.
- `describe('POST /inventory/reservations/sweep')` — with nothing to expire, returns 200 and `{ expired: 0 }`.
- `describe('GET /inventory/preorders')` — creates a product with a future `releaseDate`, sets `backorderLimit: 6` through `PATCH /inventory/levels/{productId}`, then checks the listing. The visible content stops partway through this test.

## Relationships
- `../../model` (`stockLevelModel`) — used to `$unset` `backorderLimit` through the raw collection driver, because the schema would otherwise restore its default.
- `@modules/products/tests/factories` (`createProduct`) — seeds products with options such as `onHand`, `reserved`, `title` and `releaseDate`.
- `@tests/http` — supplies `api()`, `authenticateAs` and `authenticateAsRole`. Only `api()` and `authenticateAs('admin')` are used in the visible portion.
- `@tests/setup-test-db` — provides `setupTestDb`.
- `@tests/ids` — provides `MISSING_ID`, a well-formed id that matches no product.
- `@tests/contract` — imported for its side effects only. The tests' "matches the contract" wording suggests it registers contract validation for responses. The visible code doesn't confirm this.

## Notes
- Every write request sets a fresh `Idempotency-Key` header (`randomUUID()`). The sweep and `PATCH` calls in the visible portion don't set one.
- Requests authenticate with an admin bearer token passed in the `Authorization` header.
- Movements are created through the real `receive` and `adjust` endpoints, not by inserting rows directly.
