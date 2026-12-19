---
source: src/modules/inventory/asyncapi.domain-events.yaml
source_sha256: 153565c749b29d7bf67772a7068ccf1d36d39281b79828571ca6fc4574d07120
context_sha256: 324419b6e77b0ebae44915482f3e2b185b85135b6ef62afcbac4c50839e7891d
generated_at: 2026-12-19T11:30:16.070381+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a full document) that declares the domain events the `inventory` module emits. Per its header comment, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml` and is backend-only.

## Key elements
All four events use the `outbox` transport (`x-transport: outbox`). Each has a channel, a `send` operation and a message. Each payload schema sets `additionalProperties: false`.

- **`domain.inventory.reservation_expired`** (operation `domainInventoryReservationExpired`): a hold's window closed before the order was paid, and its units are already released. It is emitted after the release. Payload: `orderId`.
- **`domain.inventory.backorder_allocated`** (`domainInventoryBackorderAllocated`): stock arrived for a paid preorder, and some preorder units became real, set-aside units. It is written through the outbox in the receipt's transaction. Payload: `orderId`, `productId`, `waiting` (number).
- **`domain.inventory.stock_retaken`** (`domainInventoryStockRetaken`): a payment landed on a released hold and its units were taken again inside the payment's transaction. Payload: `orderId`, `productIds` (string array).
- **`domain.inventory.hold_orphaned`** (`domainInventoryHoldOrphaned`): an order was paid but nothing was set aside for it. Either its hold never existed, or the hold was given up and the shelf could not cover it again. Payload: `orderId`.

Channel addresses drop the `domain.` prefix (for example, `inventory.reservation_expired`). Message and schema names follow `Inventory<Event>DomainEvent` and `Inventory<Event>DomainEventPayload`.

## Relationships
- **`src/modules/orders/asyncapi.domain-events.yaml`**: it is the sibling fragment for the `orders` module. The descriptions say `orders` listens to `reservation_expired` and cancels the order, so it doesn't stay `pending` with its stock gone.
- **`src/modules/delivery/module.ts`**: the `backorder_allocated` description names `delivery` as a consumer. It releases whatever it holds beyond `waiting`.
- **`src/modules/inventory/module.yaml`** and **`alerts.yaml`**: these are in the same module. The file itself doesn't say how they interact with it.
- The descriptions also name other consumers. `tasks` opens work from `hold_orphaned` and closes it when the order is canceled or ships. The inventory module itself consumes `stock_retaken` to refresh the catalogue's stock copy.

## Notes
- `waiting` in `backorder_allocated` is a state, not a delta. It is what is still a preorder claim on that order for that product after the allocation. `0` means all of the order's preorder units of that product are covered. This makes redelivery harmless.
- `stock_retaken` is also safe to redeliver, because the refresh only re-reads. Eventual consistency is acceptable there.
- Event names are deliberately past tense. `reservation_expired` is emitted only after the units are released.
- The operation `messages` refs use long `$ref` strings that are line-folded in the YAML. Keep the full message name intact when editing them.
