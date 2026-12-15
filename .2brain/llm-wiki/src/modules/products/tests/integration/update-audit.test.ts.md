---
source: src/modules/products/tests/integration/update-audit.test.ts
source_sha256: 220eb49ab5461c7f4b3bb750abdb02b52faf284c84f97d295f3a49d878ca8c40
context_sha256: 5d17a73b9f8a7e589d8b92cae1ac7073ccbeea984813c0387210914e88ba24df
generated_at: 2026-12-14T13:57:37.226137+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/update-audit.test.ts

## Purpose
Integration tests for the audit row written as `ADMIN_PRODUCT_UPDATED` when a product is updated. They pin down what the row's `metadata` records. Money, tax, shipping, rights and publishing fields appear as `{ from, to }` pairs under `changes`. Free-text fields and the picture appear by name only, under `changedFields`. The goal is that a "lower price, sell, restore" sequence can be read from the audit trail alone, without reconstructing it from frozen order lines.

## Key elements
- **`jest.mock('@infrastructure/observability/audit', ...)`**: replaces the audit port with `auditPortMock()` from `@tests/ports` instead of spying on it. The comment refers to `delete-restore-audit.test.ts`.
- **`setupTestDb()`** and **`afterEach(jest.restoreAllMocks)`**: set up the test database and restore mocks after each test.
- **`updatedRowMetadata(spy)`**: returns the `metadata` of the `ADMIN_PRODUCT_UPDATED` entry among the spy's `emitAuditEvent` calls.
- **Test cases** (all in `describe('productService.updateById — the audit row of a money edit')`):
  - `price`, `taxClass` and `rateType` changes produce `from` and `to` for each field that moved.
  - When a field is unset or cleared to `null`, the side that has no value is omitted. For example, `{ from: 'reduced' }` for a cleared `taxClass`, and `{ to: 'standard' }` for a newly set `rateType`.
  - `active`, `purchasable`, `requiresShipping`, `noWithdrawal`, `weight`, `sku` and `categories` get `from`/`to` pairs. `tags` is sent unchanged and does not appear.
  - A moved `releaseDate` is recorded as `{ to: startOfShopDay(date).toISOString() }`. A changed `title` appears only in `changedFields` and its text is not in the serialized metadata.
  - Values sent unchanged (`price`, `active`) write no `changes`. A rename alone yields just `{ changedFields: ['title'] }`.

## Relationships
- Imports `productService` from `src/modules/products/services/index.ts` and calls its `updateById` as the code under test, passing `callerContextAs('admin')` from `tests/support/callers.ts`.
- Reads action names from `productsAuditActions` in `src/modules/products/audit.ts`.
- Uses `emitAuditEvent` from `src/infrastructure/observability/audit.ts`. The module is mocked, and `observePort` from `tests/support/ports.ts` observes the calls.
- Seeds data with `createProduct` from `src/modules/products/tests/factories.ts`, against the DB from `tests/support/setup-test-db.ts`.
- Imports `startOfShopDay` from `src/modules/shop` to compute the expected release-date value.

## Notes
- The expected `releaseDate` is a shop-day-start ISO string, not the raw `'2031-01-01'` input.
- Each test asserts the exact metadata shape with `toEqual`, so any extra key in the audit row would fail it.
