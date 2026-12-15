---
source: src/modules/delivery/services/retention.ts
source_sha256: c4fdf7f922502704cbe76e9c3f676bbd278e0e0e450156cf310006e7e6d09553
context_sha256: ffe3cbfcc0145ccae44dbfaa6728d152198b20a42814cba5988579132ceeae89
generated_at: 2026-12-14T12:33:59.342426+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/retention.ts

## Purpose
Implements the delivery module's data-retention sweeps. Delivery rows (the record of what was promised and shipped) are kept. Only personal free text is removed: hold notes on fulfillment orders, loss notes on shipments, and the address copy on shipments once the order's own address has been scrubbed.

## Key elements
- `scrubHoldNotes(now = new Date())` unsets `holdNote` on fulfillment orders whose `updatedAt` is older than `holdNoteRetentionDays()`. It uses `updatedAt` rather than a closing date, because an order held forever never closes. It returns the number of orders scrubbed and logs at info level when the count is above 0.
- `scrubLostNotes(now = new Date())` unsets `lostNote` on shipments quiet for the same window as hold notes. `lostMessage` is kept because it was written for the buyer and mailed to them. It returns the count and logs when the count is above 0.
- `scrubDestinations(orderId)` unsets the address copy on every shipment of an order whose address was just scrubbed (`order.redacted`). It returns the count.

## Relationships
- `src/modules/delivery/repository.ts`: supplies `fulfillmentOrderRepository` and `shipmentRepository`, which perform the actual writes for all three functions.
- `src/modules/delivery/config.ts`: `holdNoteRetentionDays()` supplies the retention window. Its env var is named in the docs as `NODE_HOLD_NOTE_RETENTION_DAYS`.
- `src/domain-primitives/time.ts`: `DAY_MS` converts days to milliseconds for the cutoff.
- `src/infrastructure/adapters/logger.ts`: logs the scrub counts.
- `src/modules/delivery/jobs.ts`: the docs name `reap:delivery` as the caller of the two time-based sweeps.
- `src/modules/delivery/services/index.ts`: part of the services module surface.
- `src/modules/delivery/tests/integration/retention.test.ts`: integration tests for these functions.

## Notes
- `now` is injectable, so tests need no fake timers.
- Hold notes and loss notes share one retention setting, `holdNoteRetentionDays()`.
- `scrubDestinations` is idempotent, so a redelivered event finds nothing left to unset.
- Details are in `docs/understand/data-retention-holds.md#free-text-on-holds`.
