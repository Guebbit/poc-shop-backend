---
source: scenarios/products.ts
generated_at: 2026-12-14T10:06:30.756496+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/products.ts

## Purpose
Defines the catalogue's slice of the demo dataset: a set of named product rows plus filler rows, and the logic that seeds them. `scenarios/apply.ts` seeds these rows into a live database. An integration test (`tests/integration/scenarios/shop.test.ts`) seeds them into a throwaway database and checks the API's answers against the generated response schema. Fields a record omits fall back to the product model's `default:` via `makeProduct`.

## Key elements
- **`ProductCopy`** (internal interface): per-locale copy. `en` is required because it is the product document's own text and never a translation row. `it` is optional.
- **`NAMED_PRODUCT_COPY`**: English and Italian `title`/`description` for each key of `SEED_PRODUCT_IDS`. It is the single source for both the product records' English text and the translation batch. `barebones` has a title only and no description.
- **`namedProducts`**: an array of `makeProduct(...)` records, one per `SEED_PRODUCT_IDS` entry. Each one covers a branch the storefront and repositories exercise:
  - `dogFoodStandard`: the standard case.
  - `heaterSoftDeleted`: carries `deletedAt`, and is the only soft-deleted record.
  - `scratchPostOutOfStock`: never receives opening stock, so it stays at zero.
  - `dogBedPremium`.
  - `bundleInactive`: the inactive twin of the soft-deleted row.
  - `barebones`: deliberately minimal, with empty categories.
  - Further rows are described in the copy: `puppyCourseDigital`, `bedOffSale`, `bowlLowStock`, `bowlNoWithdrawal`, `catTreeHeavy`.
- **`fillerProductId`**: re-exported from `./products-filler`.
- **`seedProductsCollection`**: referenced in the module doc as the place where non-English languages are written as `translations` rows. Its body is not shown here.

## Relationships
- **`./products-filler`**: supplies `FILLER_PRODUCTS`, `FILLER_IMAGE_ROLE_KEYS` and `fillerProductId`. Filler rows are generated combinatorially so the catalogue looks like a real shop. They cycle a fixed pool of images.
- **`./product-ids`**: `SEED_PRODUCT_IDS` provides the IDs and the keys of the named-product copy table.
- **`src/modules/products/factories.ts`**: `makeProduct` builds each record.
- **`src/modules/products/repository.ts`**: `productRepository` is imported for seeding.
- **`scenarios/seed.ts`**: `insertIfAbsent` and the `SeedOutcome` type are used for idempotent seeding.
- **`src/kernel/translation.ts`**: `isTranslationAvailable`, `isTranslationPlan`, `planTranslations`, `writeTranslations` and `TranslationBatch` are used to write the Italian translations.
- **`src/types/index.ts`**: provides the `ProductTranslationFields` type.
- **`scenarios/flows/shop-history.ts`**: uses `fillerProductId` through this file. The opening-stock receipts it creates supply stock for the named rows. The comments name an `OPENING_STOCK` that skips the out-of-stock row.
- **`src/modules/cart/tests/unit/merge-rule.test.ts`**: a graph neighbour. The visible content shows no direct interaction.

## Notes
- English copy lives on the product document itself. It is what `text`/`title=` search and the stock board's sort read. Italian is a separate translation row.
- All images come from `./products-images.generated.json`, which is spread into each record and produced by `npm run tool -- scenario:images`. None are hand-placed.
- No named row carries stock. Stock comes from opening receipts in `shop-history`, so every unit has a movement behind it.
- Soft-deleted and inactive are independent states, but `publicScope()` hides both from public callers.
- Every rich record has non-empty `categories`, so a fresh install's facet endpoint doesn't return `[]`. `barebones` is the intentional exception.
- A product may legitimately have English copy only, and the seeder writes exactly what it finds.
- The doc comment above `namedProducts` says "six" named products, but the table lists eleven.
