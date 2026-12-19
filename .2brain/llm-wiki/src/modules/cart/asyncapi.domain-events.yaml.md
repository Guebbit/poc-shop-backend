---
source: src/modules/cart/asyncapi.domain-events.yaml
source_sha256: 898abeb284b009591ef9f2f6a14da8891df4cd050a24ff423f5a48c66ce30a91
context_sha256: 683c112d1b51cb771148b58fcf28913abd45d096dc6be2c2cbfa0a54632d92ce
generated_at: 2026-12-19T11:22:40.931771+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment declaring the domain events the cart module emits. Per its header comment, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml`, is backend-only, and is a fragment rather than a standalone document.

## Key elements
- **Channel `domain.cart.lines_removed`** (address `cart.lines_removed`, `x-transport: in-process`): emitted once per product deletion, after the product is pulled from carts, and only if at least one cart held it. Message: `CartLinesRemovedDomainEvent`.
- **Channel `domain.cart.merge_refused`** (address `cart.merge_refused`, `x-transport: in-process`): emitted once per `POST /cart/merge` that had lines it could not add at all. A line is refused because the product is no longer publicly visible, or because the cart is at its line limit and the product is new to it. It is never emitted for a merge with no such lines. Lines that merely landed with a different quantity are not included. Message: `CartMergeRefusedDomainEvent`.
- **Operations** `domainCartLinesRemoved` and `domainCartMergeRefused`: both `action: send`, each bound to its channel and message.
- **Payload `CartLinesRemovedDomainEventPayload`**: required `userIds` (string[]), `productId` (string), `titles` (locale → string map). `additionalProperties: false`.
- **Payload `CartMergeRefusedDomainEventPayload`**: required `userId` and `lines[]`. Each line has `productId`, `requested` (number) and `titles` (locale → string map). `additionalProperties: false` at both levels.

## Relationships
- `src/modules/cart/openapi.yaml`: sibling HTTP contract for the cart module. The merge-refused event is tied to `POST /cart/merge`, and the description says the merge answer shows lines that landed with another quantity.
- `src/modules/products/module.ts`: the lines-removed event follows product deletion on the products side, since the description says a product left the catalogue and was pulled out of carts.
- The `notifications` module is named in the description as a consumer. Because only the cart knows whose carts held a product, `notifications` listens to this event rather than to a product-deletion event itself.

## Notes
- `titles` is copied into the payload when the event is emitted, because the product may be gone by the time a listener reads it. A listener that wants to name the product can only quote this field.
- Both events use in-process transport, not an external broker.
- `requested` is the quantity the guest asked for.
