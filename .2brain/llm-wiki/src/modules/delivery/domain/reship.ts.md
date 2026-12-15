---
source: src/modules/delivery/domain/reship.ts
source_sha256: 048dae7d88a91c7d0acb272062230e0796180de062560ede9aa59d918ddec4f5
context_sha256: 618f78f228fc9ee7d62591b3e07daf1e67b1d3b7c678c3f615887ab55e8564f5
generated_at: 2026-12-14T12:29:47.835507+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/domain/reship.ts

## Purpose
Pure domain logic for replacing delivered goods that came back (a replacement under the legal guarantee). It decides which fulfillment orders reopen so the goods can be sent again, and how the part the shelf can't cover ("owed") is split across those reopened orders. It has no database access, so every case can be unit-tested directly. Line changes themselves go through `withLoss`, the same rule a lost parcel follows. The file only references that rule and doesn't implement it.

## Key elements
- **`ReopenableFulfillmentOrder`** (interface): the shape the plan needs from a fulfillment order. It has `id`, `physical` (digital ones have nothing to re-send), `number` (its position among the order's fulfillment orders), and `lines`.
- **`Reopening`** (interface): the units (`ProductQuantity[]`) one fulfillment order gives back, keyed by `fulfillmentOrderId`.
- **`planReopening(orders, needed)`**: takes the needed units off the shipped quantity of the physical fulfillment orders, highest `number` first.
  - For each product it sums `shippedQuantity` over matching lines in each order and takes `min(left, shipped)`.
  - It returns `Reopening[]`, or `undefined` if the order never shipped enough units of any product.
- **`shareOwed(reopenings, owed)`**: walks the reopenings in order and gives each one as much of the owed quantity per product as it reopened, without exceeding that. It returns a `Map<fulfillmentOrderId, ProductQuantity[]>` of the owed units each fulfillment order hands to the owed order.

## Relationships
- Imports the `FulfillmentLine` and `ProductQuantity` types from `./fulfillment` (`src/modules/delivery/domain/fulfillment.ts`).
- `src/modules/delivery/services/reship.ts` is the neighbor in the services layer. It is presumably the caller that applies these plans; that is not visible in this file.
- Tests live in `src/modules/delivery/tests/unit/reship.test.ts`. `fulfillment.test.ts` covers the related fulfillment domain.
- `src/modules/delivery/domain/index.ts` is the domain module's index and is a neighbor in the dependency graph.

## Notes
- `planReopening` processes products one at a time and checks `left > 0` after each. It returns `undefined` with no partial result as soon as one product falls short.
- `shareOwed` pairs with `planReopening` by design: its `reopenings` argument is what `planReopening` produced. Its output never exceeds a reopening's units, and it doesn't check that `owed` is fully covered. Any leftover owed quantity is silently dropped.
- Fulfillment orders that reopen but receive no owed units still get an entry in the result of `shareOwed`, with an empty array.
- It uses `toSorted`, so the input array isn't mutated.
- A design doc is referenced at `docs/modules/delivery.md#replacement-after-a-return`.
