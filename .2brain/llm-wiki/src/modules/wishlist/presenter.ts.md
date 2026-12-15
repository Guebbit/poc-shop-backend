---
source: src/modules/wishlist/presenter.ts
source_sha256: ce281b6ef58c431533e46764d1740d0ce7fc476eaab7086862e2d388dbe692e7
context_sha256: 132052154e8240734853845d5986d627d093012618f4abb9f7669cab0a1b7ca7
generated_at: 2026-12-14T15:04:40.093480+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/presenter.ts

## Purpose
Converts a stored wishlist document (or its absence) into the response shape that `openapi.yaml` declares as `WishlistResponse`. The output carries only product references; the client renders everything else from its own product store and gets availability from the batch read.

## Key elements
- `WishlistView` — interface for the response: `items: WishlistItem[]` and an optional `warnings?: CartWarning[]`. The warnings describe what a move into the cart could not add.
- `savedProductIds(wishlist)` — returns the product ids of a wishlist as strings, in saved order. It returns `[]` when the wishlist is `null`.
- `presentWishlist(wishlist, warnings?)` — builds a `WishlistView`. Each item is `{ productId }`. `warnings` is copied into the result only when it is non-empty.

## Relationships
- Imports the `WishlistDocument` type from `./model`, which is the stored shape it reads.
- Imports the `CartWarning` and `WishlistItem` types from `@types` (`src/types/index.ts`).
- `src/modules/wishlist/service.ts` and `src/modules/wishlist/index.ts` are neighbors in the dependency graph, so they likely consume this presenter. The file itself does not show how.
- `src/modules/delivery/tests/unit/fulfillment.test.ts` is also a graph neighbor. The file does not show what the connection is.

## Notes
- Both functions are pure and take no I/O.
- Ids are converted with `String(productId)`, so stored ids need not already be strings.
- `warnings` is omitted entirely, not set to `[]`, when it is absent or empty. Only a move into the cart supplies it.
- A `null` wishlist yields `{ items: [] }`.
