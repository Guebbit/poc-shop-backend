---
source: src/modules/orders/tests/integration/pii.test.ts
source_sha256: 249bab4af1c0735911a35aeabf4c14b0d19735521bb6d42b2d3d319c32af25be
context_sha256: b7f9d916d979ba606b08f7e5ce2462bac99b2e54bdebcd02d7b1b7f000ba87c3
generated_at: 2026-12-14T13:31:33.204320+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/pii.test.ts

## Purpose
Integration test suite verifying that an order's PII (shipping address, billing address, notes) is encrypted at rest and correctly decrypted on every read path: the `GET /orders/{id}` route, search, and the account export. It also checks that the raw collection holds no plaintext and that ciphertext moved to a different order cannot be decrypted.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `SHIPPING`, `BILLING`, `NOTES`: fixed PII fixtures. Together they cover every field the redaction must clear (billing includes `vatNumber`, shipping includes `phone`).
- `seedPiiOrder(user, email?)`: creates a product and an order with all encrypted fields set, plus an optional plaintext `email`.
- `describe('order PII at rest')` tests:
  - **No plaintext in raw collection**: `JSON.stringify` of the raw document (via `orderModel.collection.findOne`) must not contain any of the sample values.
  - **Route round-trip**: `GET /orders/{id}` with a bearer token returns decrypted shipping address, billing fields and notes.
  - **Search and export**: `orderService.search` (with `ownerScope`) and `orderService.findOwnOrders` return decrypted values.
  - **Plaintext email**: `email` can still be filtered and sorted on, using the `UNSCOPED` scope.
  - **AAD binding**: the encrypted `notes` from one order is written onto another with a raw `updateOne`. The in-memory document's `toJSON()` still works, but a document reloaded with `findById` throws on `toJSON()`. The test title says this is because the order id is in the AAD.

## Relationships
- `src/modules/orders/tests/factories.ts`: `createOrder` and `toOrderItem`.
- `src/modules/products/tests/factories.ts`: `createProduct`.
- `src/modules/orders/model.ts`: `orderModel`, used for raw collection access and reloading.
- `src/modules/orders/services/index.ts`: `orderService` (`search`, `ownerScope`, `findOwnOrders`).
- `src/infrastructure/persistence/create-repository.ts`: `UNSCOPED`, which bypasses owner scoping in search.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/http.ts`: provides `api()` for HTTP requests and `authenticateAs('user')` for a user and bearer token.
- `tests/support/api.ts`: a graph neighbor, but the file imports nothing from it directly. Requests go through the `api()` helper imported from `@tests/http`.

## Notes
- The file's imports use a mix of the `@tests/...`, `@modules/...` and `@infrastructure/...` aliases and relative paths.
- The `email` field is deliberately left unencrypted so it stays filterable and sortable.
