---
source: src/modules/orders/services/snapshot.ts
source_sha256: 93bfdb01b076b18e677f3134a1fe41e12bc1b4733c265852257e4aeb0a59a406
context_sha256: fd50fe5c4d5e1364776e962745b192213c25948b3adf2af4e072c92c0a96d071
generated_at: 2026-12-19T11:46:26.786253+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/snapshot.ts

## Purpose
Turns catalogue products into the order line snapshots that an order freezes. It sits in `services/` rather than `../domain` because it deliberately depends on infrastructure (`@infrastructure/i18n`) and `@kernel/translation`, which the domain tier must not touch.

## Key elements
- **`resolveSnapshotProducts(locale, products)`** resolves each product's translatable fields (`title`/`description`) into `locale`.
  - It binds the locale explicitly with `runWithLocale`. It calls `resolveTranslations('product', ids, localeCandidatesFor(locale))`.
  - It overlays the translated fields onto each product with `{ ...product, ...fields }`.
  - Products with no translation row come back unchanged.
- **`freezeOrderLines(locale, products, quantities)`** builds the `OrderDocumentItem[]` that every writer freezes (admin create, checkout, admin line edit).
  - It first resolves the products through `resolveSnapshotProducts`.
  - For each product it drops `imageUrl`, `thumbnailUrl` and `taxClass`.
  - It resolves `taxClass` to a `taxRate` with `resolveTaxRate`.
  - It adds `preorder` only when `isPreorder({ releaseDate }, new Date())` is true.
  - It pairs each product with `quantities[index]` and stamps the same `locale` on every line.

## Relationships
- **`@infrastructure/i18n`** (`src/infrastructure/i18n/catalog.ts`, `src/infrastructure/i18n/context.ts`, `src/infrastructure/i18n/index.ts`): provides `runWithLocale` and `localeCandidatesFor`.
- **`@kernel/translation`** (`src/kernel/translation.ts`): provides `resolveTranslations`.
- **`@modules/products`** (`src/modules/products/index.ts`, `src/modules/products/model.ts`, `src/modules/products/tax.ts`, `src/modules/products/domain/preorder.ts`): provides `isPreorder`, `resolveTaxRate` and the `ProductSnapshot` type.
- **`../model`** (`src/modules/orders/model.ts`): provides the `OrderDocumentItem` type that `freezeOrderLines` returns.
- **Tests** (`src/modules/orders/tests/unit/snapshot.test.ts`, `src/modules/orders/tests/integration/freeze-order-lines.test.ts`) cover this file.
- **`src/modules/orders/services/index.ts`** and **`src/modules/orders/services/place.ts`** are sibling files that neighbor it in the dependency graph. The file's own content doesn't show how they use it.

## Notes
- `products` must be plain objects, not hydrated Mongoose documents. Callers holding a document (e.g. from `populate()`) must call `.toObject()`. They must not call `.toJSON()`, which turns `_id` into a string `id`. Mongoose would then mint a fresh `_id` in the embedded `orderLineProductSchema`, which silently breaks `orderRepository.search`'s `productId` filter (`items.product._id`).
- The locale is passed in explicitly rather than read from ambient request context. Order creation uses the buyer's locale, which can differ from the locale the current request negotiated.
- `products` and `quantities` must be the same length and in the same order, because they are paired by index.
- `rateType` is deliberately left on the frozen product. Invoices need it to tell zero-rated lines from exempt ones. Only the resolved rate replaces `taxClass`.
- The `preorder` check relies on checkout having already refused hidden or off-sale products, so only the release date is examined.
