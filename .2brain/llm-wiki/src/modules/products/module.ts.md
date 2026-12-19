---
source: src/modules/products/module.ts
source_sha256: c08fe8e482eb4920ebe23328e2cc1bb2efd4bed5e64769f99602863d0d7c41c5
context_sha256: 41844e2937558c7211db4976d32032cc4d558a755062fe21ec5a3a4d771c40dd
generated_at: 2026-12-19T12:05:05.358347+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/module.ts

## Purpose
Manifest entry for the `products` module: the product catalogue (public read, admin write, soft delete with restore). Other contexts (cart, orders, stock) conform to this model. It reads only `shop` and communicates through the `product.created` and `product.deleted` events rather than importing sibling modules. It holds no stock; `inventory` owns counts.

## Key elements
- **Default export** – an `AppModule` object (checked with `satisfies AppModule`) with these fields:
  - `name: 'products'`.
  - `mounts` – mounts the `router` from `./routes` at `/products`.
  - `languageNeutralReads` – `['/products/facets']`.
  - `config` – `[productsConfig.slice]`, from `./config`.
  - `locales` – the `locales` directory beside this file.
  - `imageTargets` – `products`, with image writeback via `productRepository.writebackImage`.
  - `sitemapSources` – `products: productsSitemapSource`.
  - `translatables` – the `product` entity, with collection and cache tag both `products`. It spreads `productRepository.translatable` and adds `productTranslationFieldRules` from `./model`.
  - `scenario.shop` – the named catalogue states: `product.softDeleted`, `inactive`, `offSale`, `outOfStock`, `barebones`, `inStock`, `rich`, `digital`, `lowStock`, `noWithdrawal` and `heavy`.
  - `personalData: 'none'`.

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` type. The registry also exposes `sitemapSources`, so `sitemap` can list products without importing this module.
- **`./routes`, `./repository`, `./model`, `./config`, `./sitemap`**: the module wires these together. They provide the router, the repository (image writeback and translatable definition), the translation field rules, the config slice and the sitemap source.
- **`src/modules/cart/module.ts`, `src/modules/cart/asyncapi.domain-events.yaml`, `src/modules/shop-tasks/module.ts`**: sibling modules in the graph. This file does not import them. Per the header, cross-module interaction goes through emitted events.
- **Invoicing integration tests** (`src/modules/invoicing/tests/integration/`: `correct-invoice`, `credit-note-catch-up`, `issue-credit-note`, `issue-invoice`, `reencrypt`, `retention`): listed as graph neighbors. This file shows no direct interaction with them.

## Notes
- For `title` and `description`, the product row holds the default language. Translation rows hold only the other languages.
- A translation write must clear the `products` cache tag, which is why `cacheTag` is set.
- The scenario subjects are described as follows:
  - `digital` has `requiresShipping: false`.
  - `lowStock` is a single unit on no seeded order, used for the last-unit race.
  - `noWithdrawal` is made-to-order (EU Art. 16(c)), and `returns` refuses its lines.
  - `heavy` is over the express weight ceiling but within standard's.
- `scenarios/subjects.ts` pins the row behind each scenario. `tests/integration/scenarios/shop.test.ts` checks that each row has its property.
- `personalData: 'none'` is deliberate. An order line embeds its own frozen snapshot, and `orders` exports that, not this module.
- `product.created` is how `inventory` gives a new product its opening count.
