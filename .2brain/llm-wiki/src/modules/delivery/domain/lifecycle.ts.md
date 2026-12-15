---
source: src/modules/delivery/domain/lifecycle.ts
source_sha256: a097ef00315beb1975605347ef54432c9ac416d96fb2597a2a303e5e6af19304
context_sha256: 7b670e36adada3ef1f08513be22a33e1ffdce7581028cfe442c122b7b867c2d5
generated_at: 2026-12-14T12:29:23.055724+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/domain/lifecycle.ts

## Purpose
Defines the shipment status state machine for the delivery module as a single pure table (no I/O). Repository writes, `actions` flags and tests all read this table instead of spelling out statuses. Births are not events: a digital shipment is born `delivered` (`src/modules/delivery/services/cut.ts`) and a physical one is born `shipped`, and each birth is its own write.

## Key elements
- `ShipmentEvent`: the union `'deliver' | 'lose' | 'find'`.
- `SHIPMENT_EVENTS`: the events by name, each with the statuses it may start from and the status it lands on:
  - `deliver`: `shipped` → `delivered`
  - `lose`: `shipped` → `lost`
  - `find`: `lost` → `delivered`
  
  It is declared `as const satisfies Record<ShipmentEvent, LifecycleEvent<ShipmentStatus>>`, so every event must be present and the literal types are kept.
- `shipmentLifecycle`: the result of `defineLifecycle<ShipmentStatus, ShipmentEvent>(...)`. It is built from all `ShipmentStatus` values, with `initial: ShipmentStatus.shipped` and `events: SHIPMENT_EVENTS`. The table is checked once, at module load.

## Relationships
- `src/domain-primitives/lifecycle.ts`: provides `defineLifecycle` and the `LifecycleEvent` type that this file uses to build and type the table.
- `src/types/index.ts`: provides the `ShipmentStatus` enum.
- `src/modules/delivery/repository.ts` and `src/modules/delivery/services/actions.ts`: according to the file's comments, repository writes and `actions` flags consult `shipmentLifecycle`.
- `src/modules/delivery/tests/unit/lifecycle.test.ts`: the unit test for this table.
- `src/modules/delivery/domain/index.ts` and `src/modules/delivery/domain/lost.ts`: neighbors in the domain folder. This file's content doesn't show how they interact with it.

## Notes
- `lost` has no outgoing event except `find`, and `delivered` has none. Nothing in this table moves a shipment out of `delivered`.
- `initial` covers physical parcels only. Digital shipments skip the table at birth.
- Further design notes are in `docs/modules/delivery.md#the-two-records`.
