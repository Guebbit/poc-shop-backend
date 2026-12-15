---
source: src/modules/wishlist/model.ts
source_sha256: 86a824fa1d11d34b468a2f21c239c8d1defd3f1e49311c07e96acfc901e73805
context_sha256: defdd94519f492e5f8e85c083fb15202cddc1729c4bcf6d18f6175d05cde12b7
generated_at: 2026-12-14T15:04:04.643295+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/model.ts

## Purpose
Defines the Mongoose schema, TypeScript types, and model for the wishlist. A wishlist is its own collection keyed by `userId` (like the cart), so a user response can't leak it and each operation reads or writes a small document rather than the whole user. A line is just `{ productId }`, with no quantity, so an add stays a single pipeline update (see `addLine`). Anything with an amount belongs in the cart (`POST /wishlist/items/{productId}/move-to-cart`).

## Key elements
- `WishlistItem`: stored line interface, `{ productId: Types.ObjectId }`. It stays an `ObjectId` because the service reads ids before any populate.
- `WishlistDocument`: document interface with `userId`, `items`, and optional `createdAt`/`updatedAt`. It extends no contract type, because `WishlistResponse` is `{ items }`, a view of this document, and the wishlist id never reaches the wire.
- `WishlistModel`: `Model<WishlistDocument>` type alias.
- `wishlistSchema`: the exported schema.
  - `userId` is a required `ObjectId` (ref `User`) with `unique: true`, which makes "one wishlist per user" a database guarantee.
  - `items` is an array of line subdocuments that defaults to `[]`.
  - `timestamps: true`.
- Line subschema (`wishlistItemSchema`, not exported): `productId` is a required `ObjectId` (ref `Product`) with `_id: false`. Lines are addressed by product, and `WishlistItem` in `openapi.yaml` is `additionalProperties: false`, so a generated subdocument id would violate the contract.
- Index on `items.productId` (unnamed): lets product deletion find every wishlist containing that product without scanning the collection.
- `applyWishlistTransform`: result of `applySerialization(wishlistSchema)`. It maps `_id` to `id` and drops `__v`.
- `wishlistModel`: the registered `'Wishlist'` model.

## Relationships
- `@infrastructure/persistence/serialize` (`src/infrastructure/persistence/serialize.ts`): supplies `applySerialization`, used to build `applyWishlistTransform`.
- `repository.ts`: holds the queries. The model's comments say queries live there, and `applyWishlistTransform` is owed to the repository factory for its lean reads (see `normalize` in `@infrastructure/persistence/create-repository`). The `unique` `userId` is what lets the repository's add be a single upsert.
- Rules live in `./service`, per the comments. That file is not among the listed neighbors.
- `presenter.ts`: maps documents to the `{ items }` wishlist response, which the document comments describe as a view rather than this document.
- `factories.ts`, `index.ts`, and the two tests (`wishlist-races.test.ts`, `schema-contract.test.ts`) are graph neighbors. Their interactions with this file aren't visible here.

## Notes
- The `items.productId` index is deliberately unnamed. Nothing else creates it, so Mongoose's derived name can't conflict, as with the cart's twin index.
- The file repeatedly mirrors the cart module's design (`readCartLines`, the unique `userId`, the index).
- Related docs: `docs/modules/wishlist.md#the-pipeline`.
