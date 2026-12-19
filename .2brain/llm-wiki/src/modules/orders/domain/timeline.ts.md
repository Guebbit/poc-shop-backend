---
source: src/modules/orders/domain/timeline.ts
source_sha256: e83986e5a40fd42230bd816252e6ed92408a54cd4b2b7474a981ebc8ab490c3c
context_sha256: 8c8e6b8f3569bef8126f9d071add12483794376f99e93f6f32699e9492529f1e
generated_at: 2026-12-19T11:41:33.892810+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/timeline.ts

## Purpose
Defines who may read each type of order timeline row. The set of types comes from the generated contract (the entry variants' `type` enums). This file attaches an audience (`buyer` or `staff`) to every type, so no type can exist without a decision about who sees it. Visibility is decided per type, and a private row is hidden whole. Fields are never stripped at read time. It also defines the typed input shape for writing timeline rows.

## Key elements
- `OrderTimelineType`: union of all `type` values, read off `OrderTimelineEntry['type']`.
- `OrderTimelineEntryAudience`: the entry's own `audience` type.
- `TIMELINE_AUDIENCE`: a `Readonly<Record<OrderTimelineType, …>>` mapping every type to `'buyer'` or `'staff'`. Staff-only types:
  - `status_overridden`
  - `refund_failed`, `refund_canceled`, `refund_reversed`
  - `dispute_opened`, `dispute_closed`
  - `fulfillment_held`, `fulfillment_released`
  - `address_corrected`, `billing_corrected`
  - `note_added`

  All other types are buyer-visible. The comment explains the reason for each staff-only type.
- `isBuyerVisible(type)`: true when the type's audience is `'buyer'`.
- `BUYER_VISIBLE_TYPES`: the list of buyer-visible types, derived from `TIMELINE_AUDIENCE`. A buyer's timeline query narrows to it, so the page and its count hold only rows the buyer can see.
- `TimelineEntryInput`: the type for one row as `orders` writes it, from any module.
  - Each member pairs a `type` with exactly that variant's `data`.
  - `data` is required unless the variant's data is an open index signature, in which case it is `undefined`.
  - `text` is accepted only on variants that declare it.
  - Optional `actor` (absent for the system) and `at` (the write's own instant when omitted).
  - Internal helper types: `VariantOf`, `DataField`, `TextField`, `InputOf`.

## Relationships
- Imports `OrderTimelineEntry` from `@types` (`src/types/index.ts`). All types here are derived from that generated contract type.
- Its neighbors include `src/modules/orders/domain/index.ts`, `src/modules/orders/model.ts`, `src/modules/orders/presenter.ts`, `src/modules/orders/repository.ts`, `src/modules/orders/services/status.ts` and `src/modules/orders/services/timeline.ts`. These are likely consumers of the audience table, the buyer-visible list, or the input type. The file itself doesn't show how each one uses it.
- `src/modules/orders/tests/contract/timeline-variants.contract.test.ts` checks that the contract's `OrderTimelineType` schema is split exactly by the variants. `src/modules/orders/tests/unit/timeline.test.ts` is the unit test neighbor.

## Notes
- Because `TIMELINE_AUDIENCE` is a `Record` over the generated enum, adding a contract type without an audience row fails to compile. A row with no matching type fails too.
- `BUYER_VISIBLE_TYPES` casts keys with `as OrderTimelineType`, because `Object.entries` loses the key type.
- Free text (`text`) is only for types whose variant carries it, and only when `orders` owns it, since it has its own retention clock.
- `VariantOf` is distributive instead of using `Extract`, because `Extract` would give `never` for a variant whose `type` is a subset of a wider enum.
- Further documentation: `docs/modules/orders.md#the-timeline`.
