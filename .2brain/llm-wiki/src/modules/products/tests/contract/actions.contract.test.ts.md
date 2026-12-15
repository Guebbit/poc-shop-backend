---
source: src/modules/products/tests/contract/actions.contract.test.ts
source_sha256: fa998c7c0d25dc1c9e5bae5c0e07b17fea55fa09882711e3b48dd23dcd7a4245
context_sha256: e9d4295b8f039746d29e25fd53e20e9e0730b7fb51e5b3d8a514f9a409b28215
generated_at: 2026-12-14T13:54:44.261190+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/contract/actions.contract.test.ts

## Purpose
Contract tests for the `actions` flags on products. These are the per-row booleans `update`, `delete`, `restore` and `hardDelete`, which tell the caller which buttons they may press. The tests check that guests and customers always see every flag `false`, that staff see the real flags, and that a deleted row offers restore instead of delete. They also check that the cache shared with guests never leaks staff flags.

## Key elements
- `NOTHING`: the expected all-`false` actions object.
- `actionsOfRows(response)`: maps a list response's `body.items` to their `actions`.
- `GET /products — actions` (`describe`):
  - Parameterized test: a guest and a `customer` both get `[NOTHING]`.
  - Staff test: an `admin` calls `GET /products?deleted=include`. A live row gets `{update: true, delete: true, restore: false, hardDelete: true}`. A soft-deleted row gets `{update: true, delete: false, restore: true, hardDelete: true}`.
  - Cache test: an admin request goes first, then a guest request. The guest must still see `[NOTHING]`.
- `GET /products/{id} and the writes — actions` (`describe`):
  - On a single-product read, a guest gets `NOTHING` and an admin gets the real flags.
  - `POST /products/{id}/restore` on a deleted product returns 200 with `actions` matching `{delete: true, restore: false}`.

## Relationships
- `@tests/contract` is imported for its side effects only. The file uses no named imports from it.
- `setupTestDb()` from `tests/support/setup-test-db.ts` is called at module level to prepare the test database.
- `api()` and `authenticateAsRole()` from `tests/support/http.ts` make HTTP requests to the app and get a bearer token for a role (`admin`, `customer`). The file does not import `tests/support/api.ts` directly.
- `createProduct()` from `src/modules/products/tests/factories.ts` seeds rows. It accepts overrides such as `title` and `deletedAt`.

## Notes
- The guest cache test depends on request order. It warms the cache with an admin response first, then checks that the guest response is unaffected.
- Staff are represented only by the `admin` role. No other staff roles are exercised.
