---
source: src/modules/cart/asyncapi.domain-events.yaml
source_sha256: 898abeb284b009591ef9f2f6a14da8891df4cd050a24ff423f5a48c66ce30a91
context_sha256: ccf1492855582742a1b5e02e1ae6bded3fd94e68c13e6ca45289d66a53433a40
generated_at: 2026-12-14T12:17:27.990003+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment declaring the domain events the cart module emits. It is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml`, is backend-only, and is not a standalone document. Both events use the `in-process` transport.

## Key elements
- **Channel `domain.cart.lines_removed`** (address `cart.lines_removed`): emitted once per product deletion, after the product is pulled from carts, and only if at least one cart held it.
  - Message `CartLinesRemovedDomainEvent`, payload `CartLinesRemovedDomainEventPayload`.
  - Required fields: `userIds` (string array), `productId`, and `titles` (locale → name map, copied from `product.deleted`).
- **Channel `domain.cart.merge_refused`** (address `cart.merge_refused`): emitted once per `POST /cart/merge` when some guest-cart lines could not be added at all. Reasons: the product is no longer publicly visible, or the cart is at its line limit and the product is new to it. It is never emitted for a merge with no such lines.
  - Message `CartMergeRefusedDomainEvent`, payload `CartMergeRefusedDomainEventPayload`.
  - Required fields: `userId`, and `lines[]`. Each line requires `productId`, `requested` (number, the quantity the guest asked for) and `titles`.
- **Operations** `domainCartLinesRemoved` and `domainCartMergeRefused`: both `action: send`, each bound to its channel and message.
- **Schemas**: all objects use `additionalProperties: false`, except the `titles` maps, which allow string values per locale.

## Relationships
- `src/modules/cart/module.yaml` is the cart module's own manifest. It is a neighbor in the dependency graph, but this file does not reference it.
- `src/modules/delivery/asyncapi.domain-events.yaml` is the delivery module's fragment of the same shared `domain-events` contract. The two are sibling fragments, and this file contains no cross-references to it.

## Notes
- `titles` is snapshotted into the events because the product may be gone (deleted) by the time a listener reads the message.
- `lines_removed` belongs to the cart rather than to `notifications` listening to `product.deleted`, because only the cart knows whose carts held the product.
- A line that merged with a different quantity is deliberately excluded from `merge_refused`. The merge response shows it instead.
