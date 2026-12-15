---
source: src/modules/inventory/asyncapi.domain-events.yaml
source_sha256: 153565c749b29d7bf67772a7068ccf1d36d39281b79828571ca6fc4574d07120
context_sha256: 4f96db9a8d076e2b37a7bed398408d4404d30a28a7418491d24d46ef38215885
generated_at: 2026-12-14T12:37:48.563689+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment (not a full document) declaring the domain events the inventory module emits. Per its header comment, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml` and is backend-only. It defines the channels, send operations, message wrappers and payload schemas for those events.

## Key elements
Each event has a channel, a `send` operation, a message and a payload schema. All channels use `x-transport: outbox`.

- **`domain.inventory.reservation_expired`** (op `domainInventoryReservationExpired`). A hold's window closed before the order was paid, and its units are already released. It is emitted after the release, so it is named in the past tense. The `orders` listener cancels the order. Payload: `orderId`.
- **`domain.inventory.backorder_allocated`** (op `domainInventoryBackorderAllocated`). Stock arrived for a paid preorder, and some of an order's preorder units of one product became set-aside units. It is written through the outbox in the receipt's own transaction. Payload: `orderId`, `productId`, `waiting`.
- **`domain.inventory.stock_retaken`** (op `domainInventoryStockRetaken`). A payment landed on a released hold and its units were taken again inside the payment's transaction. The inventory module then refreshes the catalogue's stock copy. Payload: `orderId`, `productIds[]`.
- **`domain.inventory.hold_orphaned`** (op `domainInventoryHoldOrphaned`). An order was paid but nothing was set aside for it. Either its hold never existed, or the hold was given up and the shelf could not cover it again. The `tasks` module opens work from it and closes that work when the order is canceled or ships. Payload: `orderId`.
- **`components.messages`**: `Inventory…DomainEvent` wrappers with `name`, `title` and a `$ref` to the payload.
- **`components.schemas`**: `Inventory…DomainEventPayload` objects, all with `additionalProperties: false`.

## Relationships
- **`src/modules/orders/asyncapi.domain-events.yaml`**: the sibling fragment for the `orders` module, using the same fragment pattern. The `reservation_expired` description names `orders` as the listener that cancels the order.
- **`src/modules/inventory/alerts.yaml`**: the file only shows that it sits beside this one in the module. No direct reference appears in this file's content.

## Notes
- `backorder_allocated.waiting` is the remaining preorder claim for that order and product after the allocation. It is a state, not a delta, so a redelivery is harmless: `delivery` releases whatever it holds beyond `waiting` and finds nothing beyond it the second time. `0` means all of that product's preorder units on the order are covered.
- `stock_retaken` exists because the counters moved inside the payment's transaction, where the catalogue's stock copy cannot be written (it would not roll back). Eventual consistency is accepted, and a redelivery only re-reads.
- `hold_orphaned` is written in the payment's own transaction.
- Operation `messages` refs use long `$ref` strings, split across lines with `\` continuations. Keep these intact when editing.
- Payload `waiting` is typed `number`, not `integer`.
