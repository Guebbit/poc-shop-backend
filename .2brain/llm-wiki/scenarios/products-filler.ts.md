---
source: scenarios/products-filler.ts
source_sha256: 8121b045abc3ec803571a886017bad5d3555f1704a0dcc7f13653bd722c0e511
context_sha256: e0af5f47777d4b8506a93289c85855d444260ae2d822d773b4d37ab79bccc684
generated_at: 2026-12-14T10:06:13.096054+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/products-filler.ts

## Purpose
Builds the catalogue's combinatorial "filler" product rows from a few hand-picked word lists using plain nested loops, not a random generator, so the demo catalogue is identical on every boot and restore. It supplies only words, prices, stock, weights and tax treatment. `./products` attaches ids and images. The catalogue is a bilingual (English and Italian) pet-supply retailer.

## Key elements
- `FILLER_IMAGE_ROLE_KEYS`: a fixed pool of 20 image role keys (`filler-00` to `filler-19`). It does not grow with the grid, so more rows just share the same images already fetched by `npm run tool -- scenario:images`.
- `FillerProduct` (exported interface): one filler row before id and image are attached. Fields:
  - Core fields: `title`, `description`, `price` (decimal text), `openingStock`, `categories`, `tags`.
  - Optional fields: `weight`, `taxClass`, `rateType`, `requiresShipping?: false` (marks a digital good).
  - `translations: { en, it }`, each a `FillerCopy` with a title and description.
- `ANIMALS`: six species (Dog, Cat, Rabbit, Bird, Reptile, Small Animal), each with a category slug and an Italian plural name.
- `PRODUCT_TYPES`: seven lines (Bed, Carrier, Feeding Bowl, Water Dispenser, Grooming Kit, Enrichment Toy, Health Supplement). Each has a slug, blurb, `basePrice`, `weight` in grams, an optional `tax`, and an Italian name and blurb.
  - Feeding Bowl is zero-rated.
  - Water Dispenser is zero with `exempt`.
  - Health Supplement is `reduced`.
- `TIERS`: Standard (×1), Premium (×1.6) and Heavy-Duty (×1.3), each with an English and Italian qualifier.
- `GRID_PRODUCTS`: the full animal × type × tier product, 6 × 7 × 3 rows.
  - Price is `round(basePrice × multiplier) + animalIndex × 2`.
  - `openingStock` is `max(5, 60 − tierIndex×15 − typeIndex×3 + animalIndex×2)`.
  - `weight` is the type weight plus `tierIndex × 100`.
  - `categories` is `[animal.slug]` and `tags` is `[type.slug, tier.slug]`.
  - The type's `tax` is spread onto the row.
- `DIGITAL_GUIDES`: two PDF care guides (Dog, Cat), appended after the grid. They are priced at `'9.00'`, have `openingStock` 100, and are tagged `digital` and `guide`. The visible part of the file ends partway through their definition.

## Relationships
- `./products` (`scenarios/products.ts`): consumes these rows, adds ids and images, cycles through `FILLER_IMAGE_ROLE_KEYS` by index, and writes the `it` translation rows. The soft-deleted, inactive and out-of-stock states live on its named rows, not here.
- `scenarios/flows/shop-history.ts`: stocks each row by calling `POST /inventory/levels/{productId}/receive` with `openingStock`. Stock is not a seeded column.
- `scenarios/tools/generate-seed-images.ts`: the `scenario:images` tool populates the image roles named by `FILLER_IMAGE_ROLE_KEYS`.
- `src/types/index.ts` (`@types`): provides the `TaxClass` and `RateType` types used for `taxClass` and `rateType`.

## Notes
- Order matters: `DIGITAL_GUIDES` is appended after the grid so every grid row keeps its index, and with it its id and picture. Changing the axes' order or inserting rows mid-grid would shift them.
- `en` copy is built from the same template call as the flat `title` and `description`, so they can't drift.
- Italian uses plural animal names, and the Heavy-Duty tier uses the invariant "Extra Resistente" to avoid gender agreement with the type nouns.
- Random generation is avoided deliberately. The module doc points to `tests/support/contract-data.ts` for why `@faker-js/faker` isn't used (ESM-only, breaks ts-jest).
