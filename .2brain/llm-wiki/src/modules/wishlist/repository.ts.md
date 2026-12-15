---
source: src/modules/wishlist/repository.ts
source_sha256: 72383580222bb8dd7e699f389a6e4b42a45768e2e37c02097591be41d295124d
context_sha256: d361747bc67f35dbd688473a3253e85776752305f3ee14c790ace14cafaef780
generated_at: 2026-12-14T15:05:08.001589+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/repository.ts

## Purpose
Persistence layer for wishlists. It exposes the standard CRUD from the shared repository factory, plus the wishlist-specific writes: add a line, remove a line, delete a user's whole wishlist, and strip a deleted product from every wishlist. Every per-list write is keyed by `userId`, which is `unique` on the schema, so callers never fetch a wishlist before changing it.

## Key elements
- **`WISHLIST_LIMIT_REACHED`**: string constant (`'wishlist-limit-reached'`). `addLine` resolves it when the list is full and does not already hold the product.
- **`wishlistRepository`**: the exported object. It spreads `createRepository(wishlistModel, { transform: applyWishlistTransform })` and adds these methods:
  - `findByUserId(userId)`: returns the user's wishlist, or `null` if they never saved anything. No placeholder documents are created.
  - `addLine(userId, productId)`: one `findOneAndUpdate` with an upsert and an aggregation-pipeline update. It appends `{ productId }` only if the product is absent and the list has fewer than `wishlistMax()` items. It returns the document as it was *before* the write (`returnDocument: 'before'`), then reads the wishlist again. It resolves `{ wishlist, added }` or `WISHLIST_LIMIT_REACHED`.
  - `removeLine(userId, productId)`: `$pull` filtered on both `userId` and `items.productId`. It returns the updated document, or `null` if the wishlist or the line is missing.
  - `deleteByUserId(userId, session?)`: `deleteOne`, with an optional Mongoose `ClientSession`. It resolves `void`.
  - `removeProductFromAll(productId)`: runs `distinct('userId', filter)`, then `updateMany` with `$pull`. It returns the affected owner ids as strings.

## Relationships
- `src/modules/wishlist/model.ts`: supplies `wishlistModel`, `applyWishlistTransform` and the `WishlistDocument` type.
- `src/modules/wishlist/config.ts`: supplies `wishlistMax()`, the list-size cap used in `addLine`.
- `src/infrastructure/persistence/create-repository.ts`: supplies `createRepository`, `toObjectId`, and the `Repository` and `Wire` types.
- `src/modules/wishlist/service.ts`: sits alongside this file in the dependency graph. The comments say `removeLine`'s `null` lets the service answer 404 without a second query.
- `src/modules/wishlist/tests/integration/service.test.ts` and `scenarios/wishlist.ts` also sit alongside this file in the dependency graph.
- The comments compare it to `../cart/repository` (`upsertLine`, `removeLine`, and a twin of `removeProductFromAll`).

## Notes
- **No retry loop**, unlike the cart. Two things make it unnecessary:
  - The append decision runs inside the single pipeline update, on the document mongod holds, so it cannot put a product on two lines or past the cap.
  - The upsert filter is an exact equality on `userId`, the unique index's own key. Mongod resolves that atomically, so no E11000 reaches the caller. The comments say this would break if the filter ever stopped being an equality.
- `added` is derived from the pre-write document, not from `modifiedCount`, because the timestamp bump makes every write a modification. Saving a product that is already held at the cap succeeds with `added: false`.
- The update uses the `updatePipeline: true` option, because Mongoose refuses an array update without it.
- The `WISHLIST_LIMIT_REACHED` check relies on the pre-write document. It requires `before` to exist, so a freshly created list never trips it.
- `addLine` reads the document in a second query after the write (`wishlist!`), so the returned wishlist is a separate read from the upsert.
- Every method is `async`, or returns a promise, and builds its filter with `toObjectId`. That throws on a malformed id; the comments point to `create-repository.ts` for how this decides between a 4xx and a 500.
- `removeProductFromAll` is a read-then-pull, so there is a gap between the two steps and the code tolerates it.
- The repository type is written out explicitly to avoid TS7056, where TypeScript cannot serialize the large inferred Mongoose generics.
