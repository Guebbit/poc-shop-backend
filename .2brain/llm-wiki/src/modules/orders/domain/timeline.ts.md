---
source: src/modules/orders/domain/timeline.ts
source_sha256: e83986e5a40fd42230bd816252e6ed92408a54cd4b2b7474a981ebc8ab490c3c
context_sha256: e0b04a4538df6768c96f94bfd5e4f8d3a1e98f7ebc5c883f77b0b6005fc95e84
generated_at: 2026-12-15T06:19:51.405852+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/timeline.ts

## Purpose
Defines who may read each type of order timeline row. The set of types comes from the generated contract (the entry variants' `type` enums). This file adds a required audience (`buyer` or `staff`) for each type, so no type can exist without a decision about who sees it. Visibility is decided per type, and a private row is hidden whole. Fields are never stripped at read time.

## Key elements
- `OrderTimelineType`: union of every timeline row type, read off `OrderTimelineEntry['type']`.
- `OrderTimelineEntryAudience`: the entry's own `audience` type.
- `TIMELINE_AUDIENCE`: a `Readonly<Record<OrderTimelineType, OrderTimelineEntryAudience>>` that maps every type to `'buyer'` or `'staff'`. Because it is a `Record` over the generated enum, a contract type with no row here fails to compile, and so does a row with no type. A doc comment gives the reason for each staff-only type. These are status overrides, fulfillment holds and releases, address and billing corrections, refund failed/canceled/reversed, dispute opened/closed, and `note_added`.
- `isBuyerVisible(type)`: returns true when the type's audience is `'buyer'`.
- `BUYER_VISIBLE_TYPES`: the list of types whose audience is `'buyer'`, derived from `TIMELINE_AUDIENCE`. A buyer's timeline query narrows to these types, so the page and its count hold only rows the buyer can see.
- `TimelineEntryInput`: the type of one row as `orders` writes it, from any module.
  - It is a distributive union with one member per type. Each member pairs `type` with that variant's `data`, and has optional `actor` (`string | null`) and `at` (`Date`; the write's own instant when omitted).
  - `data` is required unless the variant's generated shape is an open index signature, in which case it must be `undefined`.
  - `text` is accepted only on variants that declare it.
  - Internal helper types `VariantOf`, `DataField`, `TextField` and `InputOf` build this union and are not exported.

## Relationships
- Imports the `OrderTimelineEntry` type from `@types`, which resolves to `src/types/index.ts`. All types here derive from it.
- Its neighbors include `src/modules/orders/domain/index.ts`, `src/modules/orders/model.ts`, `src/modules/orders/presenter.ts` and `src/modules/orders/services/timeline.ts`. The file content doesn't show how they use it. The doc comments say the audience table drives the buyer-narrowed timeline query and that other modules write rows through `TimelineEntryInput`.
- `src/modules/orders/tests/contract/timeline-variants.contract.test.ts` is related. The comments say a contract test checks that the variants split the contract's `OrderTimelineType` schema exactly.
- `src/modules/orders/tests/unit/timeline.test.ts` is also related.

## Notes
- Adding a new type to the contract requires choosing its audience here, or the build fails.
- Free text in `text` is only for types whose variant carries it, and only when `orders` owns it, because it has its own retention clock. Ids, codes and numbers go in `data`.
- `BUYER_VISIBLE_TYPES` uses a cast (`as OrderTimelineType`) because `Object.entries` loses the key type.
- `VariantOf` is written as a distributive conditional type. `Extract` would give `never` for a variant whose `type` is a subset of a wider enum.
- See `docs/modules/orders.md#the-timeline`.
