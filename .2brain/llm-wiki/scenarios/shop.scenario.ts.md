---
source: scenarios/shop.scenario.ts
source_sha256: f24f5ddbb6380bdd84a4626c0c96e0dd43902a9d79a5689010c99d45335a79f6
context_sha256: 2c9a820da1ef7efeb9efd6210dc6b8c71e645337e710f647e058c95eed18b348
generated_at: 2026-12-14T10:07:45.105342+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/shop.scenario.ts

## Purpose
Defines the `shop` scenario: the `furnished` starting rows (the access model and every `moduleFixtures` fixture) followed by the order book that `scenarios/flows/shop-history.ts` plays out. It is discovered by `npm run regenerate` (which generates the scenario registry), so removing the scenario means deleting this file rather than editing the registry.

## Key elements
- `scenario` (exported): the object `scenarios/index.ts` registers under the name `shop`. It has three fields:
  - `seed`: reused from the `furnished` scenario (`furnished.seed`).
  - `drive`: `driveShopHistory`, imported from `scenarios/flows/shop-history.ts`.
  - `subjects`: `SHOP_SUBJECTS`.
- `SHOP_SUBJECTS` (module-private): a read-only record from guarantee name to a pinned row id. It holds one entry per guarantee a module declares in its own `module.ts` (`AppModule.scenario`). Every entry is a `product.*` guarantee: `softDeleted`, `inactive`, `offSale`, `outOfStock`, `barebones`, `inStock`, `rich`, `digital`, `lowStock`, `noWithdrawal` and `heavy`. Each maps to an id from `SEED_PRODUCT_IDS`.

## Relationships
- `scenarios/furnished.scenario.ts`: supplies the `seed` (starting rows) through its exported `scenario`.
- `scenarios/flows/shop-history.ts`: supplies `driveShopHistory`, which becomes the scenario's `drive`.
- `scenarios/product-ids.ts`: supplies `SEED_PRODUCT_IDS`, the fixed product ids that `SHOP_SUBJECTS` pins.

## Notes
- Only `products` pins rows here. Every other guarantee names a row the flows produce, and those ids exist only after a process has run the flows.
- `tests/integration/scenarios/shop.test.ts` holds the declared guarantees and `SHOP_SUBJECTS` equal in both directions. A guarantee that is declared but never pinned fails the suite. So does a subject left behind after the module that wanted it was deleted.
