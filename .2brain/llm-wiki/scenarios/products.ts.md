---
source: scenarios/products.ts
source_sha256: d0e97cbe67eb6c6b4c9dfcc966645e91751225cb97d136bd76039e43895daf31
context_sha256: b83e1ef77d0b863a073315c86d5b18bbb6613d4ebe1011e5e4e1cd5d39edc725
generated_at: 2026-12-19T10:35:11.905273+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/products.ts

## Purpose
Defines the catalogue's slice of the demo dataset: a set of named product records plus per-locale copy for each. `scenarios/apply.ts` seeds these rows into a live database. `tests/integration/scenarios/shop.test.ts` seeds them into a throwaway one and checks the API's answers against the generated response schema. Fields a record leaves out fall back to the product model's `default:` values via `makeProduct`.

## Key elements
- `ProductCopy` (internal interface): per-locale copy for one product. `en` is required because it is the product document's own text. `it` is optional, since an English-only product is a legitimate state.
- `NAMED_PRODUCT_COPY`: a `Record` keyed by every `SEED_PRODUCT_IDS` key. It holds English and Italian `title`/`description` for 11 products: `dogFoodStandard`, `heaterSoftDeleted`, `scratchPostOutOfStock`, `dogBedPremium`, `bundleInactive`, `barebones`, `puppyCourseDigital`, `bedOffSale`, `bowlLowStock`, `bowlNoWithdrawal` and `catTreeHeavy`. It is the single source for both the product documents' English text and the translation batch. `barebones` has a title only, with no description.
- `namedProducts`: an array of `makeProduct({...})` records, each built from `SEED_PRODUCT_IDS`, the English copy and an entry spread from `productImages`. Each one covers a branch the storefront or repositories exercise:
  - `dogFoodStandard`: the standard product.
  - `heaterSoftDeleted`: carries `deletedAt`, the only soft-deleted record.
  - `scratchPostOutOfStock`: never receives opening stock, so it stays at zero after the flows run.
  - `bundleInactive`: the inactive twin of the soft-deleted record. `publicScope()` requires active and not deleted.
  - `barebones`: deliberately minimal, and the exception to the rule that rich records have non-empty `categories`.
- `fillerProductId`: re-exported from `./products-filler`, so other scenario files can address a specific filler row through this file.
- `FILLER_IMAGE_ROLE_KEYS`, `FILLER_PRODUCTS`: imported from `./products-filler`. Filler rows are added combinatorially, so the catalogue looks like a pet-supply retailer. They cycle a fixed image pool, so a larger grid needs no new downloads.
- The imports from `@kernel/translation` (`planTranslations`, `writeTranslations`, `isTranslationAvailable`, `isTranslationPlan`, `TranslationBatch`), `insertIfAbsent` / `SeedOutcome` and `productRepository` suggest the file also seeds the products collection and its translation rows (`seedProductsCollection` is mentioned in the header). That code is beyond the visible portion of the file.

## Relationships
- `./product-ids` supplies `SEED_PRODUCT_IDS`, the IDs used for every named product and for the copy table's keys.
- `./products-filler` supplies the filler products, their image role keys and `fillerProductId`.
- `public/images/seed/` holds the seed images, and its README documents them. Product images come from a generated JSON file (`npm run tool -- scenario:images`), and none are hand-placed.
- `src/modules/products/factories.ts` provides `makeProduct`, which applies model defaults.
- `src/modules/products/repository.ts` provides `productRepository`.
- `scenarios/seed.ts` provides `insertIfAbsent` and `SeedOutcome`.
- `src/kernel/translation.ts` provides the translation planning and writing helpers.
- `src/types/index.ts` provides `ProductTranslationFields`.
- `scenarios/flows/shop-history.ts` and `./wishlist` consume `fillerProductId` from this file. The shop-history flow also supplies opening stock, which is why no record here carries stock.
- `src/modules/cart/tests/unit/merge-rule.test.ts` is a graph neighbour. The visible portion shows no direct interaction with it.

## Notes
- English copy is stored on the product document itself and is what `text` / `title=` search and the stock board's sort read. Other languages are `translations` rows, not document fields.
- No named row carries stock. Stock arrives through opening receipts in `shop-history.ts`, so every unit has a movement behind it.
- Soft-deleted (`deletedAt`) and inactive are deliberately separate records, so the dataset can tell the two states apart.
- Named rows are chosen for branch coverage and not to look like a shop. The filler rows make the catalogue look like a real shop.
- Rich records have non-empty `categories`, because an empty facet endpoint on a fresh install looks broken.
