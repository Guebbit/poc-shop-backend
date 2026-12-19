---
source: src/modules/orders/tests/integration/freeze-order-lines.test.ts
source_sha256: 2e46d7428b98451a2499bfe6904a8284ab00c6cc516de93918de19209c4a4d91
context_sha256: 59e961a8ab76f240556e501e31658f6e109f8e127bda234803064a52c6889b56
generated_at: 2026-12-19T11:47:50.328925+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/freeze-order-lines.test.ts

## Purpose
Integration tests for `freezeOrderLines`, which builds the order lines an order freezes at checkout from catalogue rows and quantities. The tests need a real database because each line's VAT rate comes from the shop's dated `tax-rules` entry for the product's tax class. That entry is seeded from the starting rates.

## Key elements
- `setupTestDb()` and `beforeEach(seedStartingRates)`: set up the test DB and seed the starting tax rates before each test.
- `fakePort(overrides)`: builds a `TranslationPort` double whose methods are jest mocks with empty defaults. `canPreviewDrafts` returns `false`. Any method can be overridden per test.
- `afterEach(() => registerTranslationPort(undefined))`: unregisters the port after every test.
- `describe('freezeOrderLines')` covers these cases:
  - **Tax:** an absent `taxClass` resolves to the standard rate. `'reduced'` resolves to the reduced rate. The frozen `product` never has a `taxClass` property, only the resolved `taxRate`.
  - **Pass-through fields:** `weight`, `sku` and `rateType` are copied onto `item.product`. Each is left `undefined` when the product has none, with no default. `rateType` is carried as-is because an invoice needs the reason code, unlike `taxClass`, which is resolved and dropped.
  - **Preorder:** a `releaseDate` in the future freezes `preorder: true` and the date. A past or missing date leaves `preorder` `undefined`.

## Relationships
- `services/snapshot`: provides `freezeOrderLines(locale, products, quantities)`, the function under test. The tests call it with `'en'`.
- `@kernel/translation`: provides `registerTranslationPort` and the `TranslationPort` type. Each test registers a fake port, so no real translation backend is used.
- `@modules/tax-rules/tests/factories`: provides `seedStartingRates` and `startingRate(class)`. These seed the DB and give the expected rates for assertions.
- `@tests/setup-test-db`: provides `setupTestDb`, which sets up the database lifecycle.

## Notes
- Every test registers a translation port, even when it isn't asserting on translations. `freezeOrderLines` presumably needs one registered.
- Expected rates come from `startingRate(...)`, not hard-coded numbers, so the tests follow the seeded data.
- Most tests return the promise chain with `.then` instead of using `async`/`await`. The tax-rate tests use `async`/`await`.
