---
source: src/modules/inventory/tests/integration/figures.test.ts
source_sha256: d92272c9a4a4e90e7ca414548811c6a45dfab0f043d27da6eb6bbebfef096458
context_sha256: a07abdb00c3331524752fe6c5c214d930fb9aed113fb61bd6d10c7338b33002f
generated_at: 2026-12-14T12:43:18.836347+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/figures.test.ts

## Purpose
Integration test for the two figures the `inventory` module contributes to the observability overview. It pins the exact figure keys, because the overview names no shop figure and a renamed key would otherwise go unnoticed. It also checks the values each figure computes against a real test database.

## Key elements
- `figures`: the result of `resolveFigures([inventoryModule])`. It is built at module load, the way the overview's `onRegistered` resolves figures. It maps keys to async functions.
- Test "declares exactly inventory.lowStock and inventory.unitsReserved": asserts the sorted key set is exactly those two keys.
- Test "counts low stock among public products only, with preorders out": creates five products and expects `inventory.lowStock` to resolve to `2`.
  - Counted: active products with `onHand: 2, reserved: 0`, and with `onHand: 40, reserved: 40`.
  - Not counted: active with `onHand: 400`, inactive with `onHand: 1`, and an active product with `onHand: 0` and a future `releaseDate` (a preorder).
- Test "sums the units held by reservations, inactive products included": expects `inventory.unitsReserved` to be `0` when empty. After creating two products with `reserved` 30 (active) and 4 (inactive), it expects `34`.
- `beforeEach`: clears `stockLevelModel` with `deleteMany({})`.

## Relationships
- `@kernel/registry` (`src/kernel/registry.ts`): supplies `resolveFigures`, which turns the module's declared figures into callable functions.
- `../../module` (`src/modules/inventory/module.ts`): the default export `inventoryModule` is the module whose figures are resolved.
- `../../model` (`src/modules/inventory/model.ts`): `stockLevelModel` is used to reset stock data between tests.
- `@modules/products/tests/factories` (`src/modules/products/tests/factories.ts`): `createProduct` seeds products together with their stock (`onHand`, `reserved`), activity (`active`) and `releaseDate`.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` is called at the top level to provide the test database.

## Notes
- `beforeEach` clears only `stockLevelModel`. This file does not clear products, so anything else relies on `setupTestDb` and the factories.
- Low-stock results depend on both stock levels and product state: whether the product is active, and whether it is a preorder. Which of these the module decides is not visible in this file.
- The `lowStock` test's sample data implies that the threshold lies between 2 and 400. It also implies that a fully reserved product (`onHand: 40, reserved: 40`) counts as low. The exact threshold and availability formula are defined elsewhere.
