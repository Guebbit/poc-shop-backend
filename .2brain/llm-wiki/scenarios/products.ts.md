---
source: scenarios/products.ts
generated_at: 2026-12-15T05:53:05.822850+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/products.ts

## Purpose
Defines the catalogue's slice of the demo dataset: a set of named product records plus per-locale copy. `scenarios/apply.ts` seeds these rows into a live database. `tests/integration/scenarios/shop.test.ts` seeds them into a throwaway database and checks the API's answers against the generated response schema. Fields a record omits fall back to the product model's `default:` through `makeProduct`.

## Key elements
- `fillerProductId` is re-exported from `./products-filler`. Other scenario files, such as `./wishlist` and `scenarios/flows/shop-history.ts`, use it to address specific filler rows without importing the filler module directly.
- `ProductCopy` (internal interface) holds one product's copy. `en` is required and `it` is optional.
- `NAMED_PRODUCT_COPY` maps each `SEED_PRODUCT_IDS` key to its English and Italian `title`/`description`. It is the single source for both the product documents and the translation batch. The 11 entries are:
  - `dogFoodStandard`
  - `heaterSoftDeleted`
  - `scratchPostOutOfStock`
  - `dogBedPremium`
  - `bundleInactive`
  - `barebones`
  - `puppyCourseDigital`
  - `bedOffSale`
  - `bowlLowStock`
  - `bowlNoWithdrawal`
  - `catTreeHeavy`
- `namedProducts` is an array of `makeProduct({...})` calls. Each call sets `id`, English `title`/`description`, `price`, `categories`, `tags`, and the images spread from `productImages.<key>`. Each record exists to cover a branch the storefront and repositories exercise:
  - `heaterSoftDeleted` sets `deletedAt`.
  - `scratchPostOutOfStock` is the row that never receives opening stock.
  - `bundleInactive` is the inactive twin of the soft-deleted row.
- The file also imports the translation helpers (`planTranslations`, `writeTranslations`, `isTranslationAvailable`, `isTranslationPlan`), `productRepository`, and `insertIfAbsent`/`SeedOutcome`. The doc header refers to a `seedProductsCollection` that writes the `translations` rows. Its body is not in the visible portion of the file.

## Relationships
- `./product-ids` supplies `SEED_PRODUCT_IDS`, which keys both the copy map and the named records.
- `./products-filler` supplies `FILLER_PRODUCTS`, `FILLER_IMAGE_ROLE_KEYS` and `fillerProductId`. Filler rows are added combinatorially so the catalogue looks like a real shop. They cycle a fixed image pool, so a larger grid needs no new downloads.
- `@modules/products/factories` supplies `makeProduct`.
- `@modules/products/repository` supplies `productRepository`.
- `@scenarios/seed` supplies `insertIfAbsent` and `SeedOutcome`.
- `@kernel/translation` supplies the helpers for planning and writing translation rows.
- `@types` supplies `ProductTranslationFields`.
- `scenarios/flows/shop-history.ts` supplies opening stock by receipt. It refers to `OPENING_STOCK`, which is how every unit on the shelf gets a stock movement behind it.
- `src/modules/cart/tests/unit/merge-rule.test.ts` is a graph neighbour. Its link to this file is not visible in the shown content.

## Notes
- English `title`/`description` live on the product document itself. This is the default language, and it is what `text`/`title=` search and the stock board's sort read. Other languages are `translations` rows, never document fields.
- All images come from `./products-images.generated.json`, produced by `npm run tool -- scenario:images`. None are hand-placed.
- No named row carries stock. Stock only appears when `scenarios/flows/shop-history.ts` opens receipts, so the out-of-stock row is simply the one that never gets a receipt.
- `categories` is non-empty on every rich record, because an empty facet endpoint on a fresh install looks broken. `barebones` is the deliberate exception. It is minimal and has no `description` in either locale.
- Soft-deleted and inactive are kept as independent states. `publicScope()` requires active and not deleted, so the two look the same from outside but remain distinct in the dataset.
- Italian copy is optional by design. A product shipped in English alone is treated as a legitimate catalogue state, and the seeder writes exactly what it finds.
- The `namedProducts` doc comment says "six named products", but `NAMED_PRODUCT_COPY` lists eleven keys. The comment may be stale, or only some entries may be in `namedProducts`. The visible portion doesn't show which.
