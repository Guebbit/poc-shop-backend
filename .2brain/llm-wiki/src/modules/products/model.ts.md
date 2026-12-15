---
source: src/modules/products/model.ts
source_sha256: c16f6f74f5b74a229539bb9571cc37b60677f3d8d3570e89c63b4dad92ed6198
context_sha256: 57dadcd81ed780edfc640db96c5cbf77a7ffe33242c4de8d9beefe4e27a9195e
generated_at: 2026-12-14T13:51:09.744758+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/model.ts

## Purpose
Defines the product Mongoose schema and its Zod request validation. The schema also holds the serialization transform that stamps the derived `currency` and `actions` fields. The product holds no stock. Availability is read from `inventory`.

## Key elements
- **`ProductRecord`**: the stored fields. It is the OpenAPI `Product` type with its dates as real `Date`s and without the derived `currency` and `actions`. It is kept separate from `Document` so lean reads and fixtures can satisfy it.
- **`ProductSnapshot`**: `ProductRecord` minus the live-shelf fields `active`, `purchasable`, `allowBackorder` and `restockDate`. It is the shape an order line remembers.
- **`ProductDocument`**: `ProductRecord` plus Mongoose's `Document`. It adds a document-only `pendingImageKey`, which is deliberately not on the snapshot.
- **`ProductModel`**: the Mongoose model type. Business logic lives in `./services` and queries in `./repository`.
- **`productTranslationFieldRules`**: the Zod rules for one locale's translation fields, taken from `UpdateProductByIdBody`. The `translatables` registry uses them as `fieldRules`.
- **`zodProductCreateSchema`, `zodProductReplaceSchema`, `zodProductUpdateSchema`**: the generated `CreateProductBody`, `ReplaceProductByIdBody` and `UpdateProductByIdBody` schemas, each with the shared `refineProduct` refinements added through `superRefine`.
- **Refinements (private)**:
  - `refineDateWithinYear` rejects a `releaseDate` or `restockDate` more than one year ahead. Past dates, absent values and `null` pass.
  - `refinePricePlaces` rejects a price with more decimal places than the shop currency's minor unit.
  - `refineProduct` runs both.
- **`productSchema`**: the stored shape. Its fields include:
  - `title`, `price` (via `moneyPath`), `taxClass` and `rateType` (enums from `TaxClass` and `RateType`).
  - `sku`, `description`, `imageUrl`, `thumbnailUrl`, `pendingImageKey`, `categories`, `tags`, `active`, `purchasable` and `releaseDate`.
  - Further fields past the visible part of the file.

## Relationships
- **`src/domain-primitives/money.ts`**: `fitsCurrency` and `minorUnitExponent` back the price decimal-places check.
- **`src/infrastructure/i18n/index.ts`** and **`context.ts`**: `t()` produces the localized refinement messages.
- **`src/infrastructure/persistence/money-field.ts`**: provides `moneyPath` for `price` and `moneyPlugin`.
- **`src/infrastructure/persistence/revision-plugin.ts`** and **`serialize.ts`**: `revisionPlugin` and `applySerialization` are imported for use on the schema.
- **`src/modules/products/domain/preorder.ts`**: `latestReleaseDate` sets the one-year limit. The preorder flag is derived there and never stored.
- **`src/modules/products/domain/actions.ts`**: imports `NO_PRODUCT_ACTIONS`.
- **`@modules/shop`**: `shopCurrency`, `shopDayOf` and `startOfShopDay` supply the currency and shop-day resolution.
- **`src/modules/orders/model.ts`**: embeds a Mongoose schema mirroring `ProductSnapshot`. It does not embed `productSchema`.
- **Cart services** (`src/modules/cart/services/preorder.ts`, `shelf.ts`, `view.ts`), **order services** (`src/modules/orders/services/place.ts`, `snapshot.ts`) and **`src/modules/orders/tests/factories.ts`**: these are graph neighbors that depend on the product model.

## Notes
- `taxClass` and `rateType` have no default. Absent `taxClass` means the shop's standard rate, and absent `rateType` means `standard`. `rateType` is only meaningful when `taxClass` is `zero`.
- SKU uniqueness is enforced by the `products_sku` index (unique, sparse), not by the field definition.
- `active` and `deletedAt` are independent. `publicScope()` requires active and not deleted.
- `purchasable: false` still lets cart accept the product, but checkout refuses it. It is ignored while `active` is false.
- `thumbnailUrl` is written together with `imageUrl` by `readUploadedImage`, never by a client. `pendingImageKey` is internal and holds an upload's quarantine key until the digest job completes.
- The preorder flag is derived from `releaseDate`, so no job is needed when the date passes.
