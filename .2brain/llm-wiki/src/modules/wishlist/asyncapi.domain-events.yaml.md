---
source: src/modules/wishlist/asyncapi.domain-events.yaml
source_sha256: 27e2e195244f40d330e93b3a4238b053a21bdfb06f1337d1316f1780f3855dd8
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T15:02:57.493162+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment declaring the domain events the wishlist module emits. Per its header comment, it is merged into a `domain-events` section and is backend-only. It is a fragment, not a standalone document.

## Key elements
- **Channel `domain.wishlist.items_removed`**: address `wishlist.items_removed`, `x-transport: in-process`. It is emitted once per product deletion, after the pull from wishlists, and only if at least one wishlist held the product.
- **Operation `domainWishlistItemsRemoved`**: `action: send`. It publishes `WishlistItemsRemovedDomainEvent` on the channel above.
- **Message `WishlistItemsRemovedDomainEvent`**: titled "Wishlist items removed". Its payload is `WishlistItemsRemovedDomainEventPayload`.
- **Schema `WishlistItemsRemovedDomainEventPayload`**: a closed object (`additionalProperties: false`) with three required fields:
  - `userIds`: array of strings, the users whose wishlists held the product.
  - `productId`: string.
  - `titles`: map of locale to name (string values).

## Relationships
No graph neighbors, so no dependency-graph interactions are recorded for this file.

## Notes
- `$ref`s such as `#/components/messages/...` and `#/channels/...` resolve only once the fragment is merged into the parent document.
- `titles` is carried in the payload because the product no longer exists. A listener that wants to name the product can only use these values.
