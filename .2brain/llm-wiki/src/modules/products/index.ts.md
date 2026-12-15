---
source: src/modules/products/index.ts
source_sha256: 7541a6757c09ddd3849d064247167a2e427b387d305b024e0d733dc830193c43
context_sha256: e335c92f3a41262737b883dc0757d1909b553314223a98da23da8b284868d1b0
generated_at: 2026-12-14T13:50:48.864977+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/index.ts

## Purpose
Public barrel for the products module, and the only surface sibling modules may import. It re-exports the service layer, events, selected config/tax helpers, domain types, and model types. The model's runtime pieces (`productRepository`, `productSchema`, `applyProductTransform`, `productModel`) are deliberately kept internal. Stock isn't here either; it lives in `@modules/inventory`.

## Key elements
- `export * from './services'`: the service layer, including `productService`. Siblings read products through it rather than touching the collection.
- `export * from './events'`: the module's published events.
- `productPagePath` (from `./config`): the path of a product's page on the paired frontend. The sitemap and the back-in-stock mail link to it.
- `resolveTaxRate` (from `./tax`): resolves a product's `taxClass` into the decimal VAT rate charged.
- `TaxClass`, `RateType` (types, from `./tax`): type-only exports.
- `export * from './domain'`: domain exports.
- `export type * from './model'`: the model's types only, with no runtime values.

## Relationships
- The comments say `resolveTaxRate` is published so the `orders` module can freeze the resolved rate onto an order line at checkout.
- The listed `cart` module files and tests are graph neighbors. Nothing in this file shows how they use the barrel beyond the rule that sibling modules import products only through it.

## Notes
- Don't add exports for the repository or model runtime here. The barrel is meant to prevent siblings from bypassing `productService`.
- `./model` is re-exported with `export type *`, so consumers get types but no schema or model values.
- The header links to `docs/understand/strategic-ddd.md` (published-language barrel) and `docs/modules/products.md`.
