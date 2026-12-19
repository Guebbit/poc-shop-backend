---
source: src/modules/products/model.ts
source_sha256: b7617dc50b2c20d46a22600a0a18a49da4787fecb7ab5e5d19e37b4a1de6a6c7
context_sha256: 57dadcd81ed780edfc640db96c5cbf77a7ffe33242c4de8d9beefe4e27a9195e
generated_at: 2026-12-19T12:04:52.049158+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/model.ts

## Purpose
Defines the product Mongoose schema and its TypeScript types. It also defines the Zod validation schemas for create, PUT and PATCH, and the serialization transform that stamps the derived `currency` and `actions`. The product holds no stock. Availability is read from `inventory`.

## Key elements
- **`ProductRecord`**: the stored fields. It is `Product` from `openapi.yaml` with real `Date`s, and it omits the derived `currency` and `actions`, which are computed at serialization and never persisted. It declares `_id` as Mongoose spells it.
- **`ProductSnapshot`**: `ProductRecord` without the fields that describe the shelf right now (`active`, `purchasable`, `allowBackorder`, `restockDate`). It is the shape an order line remembers.
- **`ProductDocument`**: `ProductRecord` plus Mongoose `Document`. It adds `id` and the document-only `pendingImageKey`, which is not on `ProductSnapshot`.
- **`ProductModel`**: the Mongoose `Model` type for `ProductDocument`.
- **`productTranslationFieldRules`**: the contract's per-locale field rules, taken from `UpdateProductByIdBody.shape.translations`. They are used by the `translatables` registry's `fieldRules`.
- **`zodProductCreateSchema`, `zodProductReplaceSchema`, `zodProductUpdateSchema`**: the generated `CreateProductBody`, `ReplaceProductByIdBody` and `UpdateProductByIdBody`, each with the shared `superRefine` business checks.
- **`refineProduct`** (internal) runs two checks:
  - **`refineDateWithinYear`**: `releaseDate` and `restockDate` may be at most one year ahead. Past dates pass, and so do absent and `null` values. The date is resolved to the shop's midnight with `startOfShopDay`, and the limit comes from `latestReleaseDate`.
  - **`refinePricePlaces`**: the price may have no more decimal places than the shop currency's minor unit.
- **`productSchema`**: the stored shape, with defaults and enums. The visible fields are:
  - `title`
  - `price` (via `moneyPath`)
  - `taxClass` and `rateType` (enums built from `TaxClass` and `RateType`)
  - optional `sku`, `description`, `imageUrl` and `thumbnailUrl`
  - `pendingImageKey`
  - `categories` and `tags` (default `[]`)
  - `active` and `purchasable` (default `true`)
  - `releaseDate`
  - further fields, including the `allowBackorder` switch, which fall beyond the excerpt

## Relationships
- **`src/domain-primitives/money.ts`**: `fitsCurrency` and `minorUnitExponent` back the price-places check.
- **`src/infrastructure/persistence/money-field.ts`**: `moneyPath` and `moneyPlugin` handle the money field.
- **`src/infrastructure/persistence/revision-plugin.ts` and `src/infrastructure/persistence/serialize.ts`**: `revisionPlugin` and `applySerialization` are imported for the schema's plugins and serialization.
- **`src/infrastructure/i18n/index.ts`**: `t` supplies the localized validation messages.
- **`src/modules/products/domain/preorder.ts`**: `latestReleaseDate` bounds the date refinement. The preorder flag itself is derived there, not stored.
- **`src/modules/products/domain/actions.ts`**: `NO_PRODUCT_ACTIONS` is imported for the derived `actions`.
- **`src/modules/orders/model.ts`**: embeds its own Mongoose schema that mirrors `ProductSnapshot`. It does not reuse `productSchema`, and its order-item `product` is typed by `ProductSnapshot`.
- **`src/modules/orders/services/place.ts`, `src/modules/orders/services/snapshot.ts` and `src/modules/orders/tests/factories.ts`**: they are neighbors in the graph. This file does not show how they use it.
- **`src/modules/cart/services/preorder.ts`, `src/modules/cart/services/shelf.ts` and `src/modules/cart/services/view.ts`**: they are neighbors in the graph. This file does not show how they use it.

## Notes
- Derived fields (`currency`, `actions`, the preorder flag) are never stored, so a date passing needs no job.
- `active: false` means hidden, and it wins over `purchasable`. `deletedAt` is independent of `active`. `publicScope()` requires active and not deleted.
- `purchasable: false` is listed but not buyable. The cart accepts it, like a sold-out product, and checkout refuses it.
- `sku` uniqueness is enforced by the `products_sku` index (`unique`, `sparse`), not by the schema field.
- `thumbnailUrl` is read-only on the contract. It is set together with `imageUrl` by `readUploadedImage`. `pendingImageKey` is internal and not part of the `Product` contract.
- `taxClass` absent means the standard class. `resolveTaxRate` in `./tax` throws on a class that has no rate. `rateType` is meaningful only when `taxClass` is `zero`.
