---
source: src/modules/products/module.ts
source_sha256: b5d3c93ad30c9d5926a579078ee6b1f4c8129fbafcd2a197d054cf36a69c20b5
context_sha256: 526871b6748ebf524e8a9bea4a8681020255ecb3c9e97b01620d119c44fb5288
generated_at: 2026-12-14T13:51:27.138999+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/module.ts

## Purpose
Manifest for the `products` module: the product catalogue, with public reads, admin writes, and soft delete with restore. It declares to the kernel registry what the module contributes (routes, config, locales, image targets, sitemap entries, translatable fields, scenario subjects). Other contexts (cart, orders, stock) conform to this model. The module reads only `shop` and emits `product.deleted` and `product.created` events instead of importing sibling modules.

## Key elements
- **Default export** is an object that `satisfies AppModule` (type from `@kernel/registry`).
- `name: 'products'`
- `mounts`: mounts the `router` from `./routes` at `/products`.
- `languageNeutralReads`: `['/products/facets']`.
- `config`: `[productsConfig.slice]`, the VAT/tax-rate config gate. The catalogue resolves a product's tax class into a rate.
- `locales`: the `locales` directory next to the file.
- `imageTargets`: `products` writes images back through `productRepository.writebackImage`.
- `sitemapSources`: `products` is served by `productsSitemapSource`.
- `translatables.product`: collection and cache tag are both `products`. It spreads `productRepository.translatable` and adds `productTranslationFieldRules` as `fieldRules`.
- `scenario.shop`: the product subjects the shop scenarios use:
  - `softDeleted`, `inactive`, `offSale`, `outOfStock`
  - `barebones`, `inStock`, `rich`
  - `digital`, `lowStock`, `noWithdrawal`, `heavy`
- `personalData: 'none'`: the catalogue holds nothing scoped to a person.

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` type. The registry reads this manifest. The sitemap is assembled through it, so `sitemap` never imports this module.
- **`src/modules/products/routes.ts`**: provides `router`.
- **`src/modules/products/repository.ts`**: provides `productRepository` (`writebackImage`, `translatable`).
- **`src/modules/products/model.ts`**: provides `productTranslationFieldRules`.
- **`src/modules/products/config.ts`**: provides `productsConfig`. `src/modules/products/tests/unit/config.test.ts` covers it.
- **`src/modules/products/sitemap.ts`**: provides `productsSitemapSource`.
- **`src/modules/shop/module.ts`** and **`src/modules/shop-tasks/module.ts`**: neighbouring manifests. `shop` is the one module this one reads. This file doesn't show how `shop-tasks` relates to it.
- **Invoicing integration tests** (`src/modules/invoicing/tests/integration/`: `correct-invoice`, `credit-note-catch-up`, `issue-credit-note`, `issue-invoice`, `reencrypt`, `retention`): neighbours in the graph. This file doesn't show how they use it.

## Notes
- `title` and `description` are the default language. Translation rows hold only the other languages.
- `products` is both the collection and the cache tag that a translation write must clear.
- `orders` freezes only the tax rate that `resolveTaxRate` returns. The rates themselves are this module's config.
- This module holds no stock. `inventory` owns counts and uses `product.created` to give a new product its opening count.
- Scenario subject meanings:
  - `digital`: the one row with `requiresShipping: false`.
  - `lowStock`: one unit, on no seeded order, used for the last-unit race.
  - `noWithdrawal`: made-to-order (EU Art. 16(c)), so `returns` refuses its lines.
  - `heavy`: over the express weight ceiling but within standard's.
- `scenarios/subjects.ts` pins the row behind each subject. `tests/integration/scenarios/shop.test.ts` checks that each has its stated property.
- Order lines embed their own frozen product snapshot. Exporting it is `orders`' job, not this module's.
- Further docs are in `docs/modules/products.md#its-neighbourhood`.
