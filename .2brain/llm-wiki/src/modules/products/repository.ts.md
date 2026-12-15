---
source: src/modules/products/repository.ts
source_sha256: 2d4e7e277a8d68aa8ff533b390e2550ae898aac3768fd6d454734ddbd34c12a5
context_sha256: 2f4356088792eee688c79ceda11c1cab1c104109d841a757dec9c531c1d2c3c6
generated_at: 2026-12-14T13:52:07.432167+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/repository.ts

## Purpose
Defines `productRepository`, the data-access layer for the product catalogue. It extends the generic repository from `createRepository` with product-specific query rules: public-visibility scoping, scoped id lookups, a sitemap page query, category/tag facets, translatable-column metadata and the image writeback. The exported type is written out explicitly because Mongoose's generics are too large for TypeScript to infer at an export boundary (TS7056).

## Key elements
- **`PUBLIC_SCOPE`** (private const): `{ active: true, deletedAt: null }`. It is the filter for what non-admin callers may see. `null` also matches a missing field.
- **`ListedProduct`** (exported interface): `{ id: string; updatedAt?: Date }`, the shape a sitemap needs.
- **`productRepository`**: the factory's base CRUD, configured with `applyProductTransform` and a `searchable` map, plus:
  - `publicScope()`: returns a copy of `PUBLIC_SCOPE` for callers outside the file.
  - `findByIdScoped(id, scope?)`: finds by id and applies the scope in the same query. With no scope it reads unrestricted (the admin branch). Returns a document or `null`. It is `async` so a malformed id, which makes `toObjectId` throw, surfaces as a rejected promise.
  - `findByIdRawScoped(id, scope)`: the same lookup, but it returns an untransformed lean object. It is meant for readers that embed a snapshot, such as an order line.
  - `findPublicById(id)`: `findByIdScoped` bound to `PUBLIC_SCOPE`.
  - `listedPage(skip, limit)`: public products sorted by `_id` ascending, projected to `id` and `updatedAt` only.
  - `facets()`: a single `$facet` aggregation over public products. It returns `{ categories, tags }` as `{ name, count }[]`, sorted by count descending and then name.
  - `translatable`: from `translatableColumnsOf(productModel)`.
  - `writebackImage`: from `imageWritebackFor(productModel)`, the writeback for the image digest pipeline.

## Relationships
- **`./model`**: supplies `productModel`, `applyProductTransform` and the `ProductDocument` type.
- **`create-repository.ts`**: supplies `createRepository`, `toObjectId`, and the `Lean` and `Repository` types.
- **`image-writeback.ts`** and **`image.worker.ts`**: `imageWritebackFor` builds `writebackImage`, and the `ImageWriteback` type comes from the worker.
- **`translatable-columns.ts`**: `translatableColumnsOf` builds `translatable`.
- The service files (`src/modules/products/services/crud.ts`, `lookups.ts`, `read.ts`, `remove.ts`, `search.ts`), `module.ts`, the test files and `scenarios/products.ts` are listed as graph neighbors of this file. The file itself shows no call sites for them.

## Notes
- **Scoped reads:** `findByIdScoped` applies the id and the scope in one query. Checking visibility after the read would risk leaking information.
- **Search and the public scope:** the `booleans` filters (`active`, `purchasable`) are effectively admin-only. A stranger's scope already pins `active: true`, so a contradicting clause returns an empty page instead of listing unlisted products.
- **Searchable config:** it covers id, text search on `title` and `description`, array-regex on `category` and `tag`, title regex, `softDelete: 'deletedAt'`, a price range (`priceMin`/`priceMax`) and sorting by `createdAt`, `price` or `title`.
- **Facets:** `facets()` uses one pipeline so both lists count against the same snapshot. Its `$match` reuses `PUBLIC_SCOPE`, so categories held only by hidden products never appear.
- **`listedPage`:** it uses skip/limit over the `_id` index, so the order stays stable while the catalogue grows at the end.
- **`writebackImage`:** the write only applies if `pendingImageKey` still matches the job's `key`. A stale or duplicate job therefore cannot overwrite a later upload, and a hard-deleted product shows up as a detectable miss. It uses `timestamps: false`, so a finished digest does not bump `updatedAt`.
- **`PUBLIC_SCOPE` placement:** it is a standalone `const` because three members use it. Reading it back through `productRepository` would only work through lazy property resolution.
