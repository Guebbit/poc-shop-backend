---
source: src/modules/webhooks/domain/event-filter.ts
source_sha256: f4b89a7a931c9c817b9bec0114ed3cd6abced533b2c0341f8470dd20beb9f8be
context_sha256: 51cf3e6a36207b703da4d1538df72dba16ebc6bb2767f290112b33da5236b604
generated_at: 2026-12-15T06:34:02.148857+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/domain/event-filter.ts

## Purpose
A pure, I/O-free check for whether a published event matches a webhook subscription's event filter. The rule is deliberately minimal: exact membership, or the `'*'` wildcard to opt into everything. There is no glob or prefix matching, because the public event catalogue (`GET /webhooks/events`) is small and flat, so callers can simply list the events they want.

## Key elements
- `ALL_EVENTS` (`'*'`): the wildcard constant. A subscription containing it matches every event in the catalogue, including events added later.
- `matchesEventFilter(eventType, filter)`: returns a boolean. It is truthy when `filter` includes `ALL_EVENTS` or includes `eventType` exactly. `eventType` is the published event (e.g. `order.paid`). `filter` is the subscription's `eventTypes`, as a `readonly string[]`.

## Relationships
- `src/modules/webhooks/domain/index.ts`: a neighbor in the domain module. It is presumably where this file is exposed to the rest of the module.
- `src/modules/webhooks/services/publish.ts` and `src/modules/webhooks/services/attempt.ts`: the service-layer files that depend on this file. Both are listed as graph neighbors, so they are consumers of the filter logic.
- `src/modules/webhooks/tests/unit/event-filter.test.ts`: the unit tests for this file.

## Notes
- Matching is case-sensitive, exact string equality. A pattern such as `order.*` is not special. It is just a string that matches nothing unless an event has that exact name.
- Because `ALL_EVENTS` applies to future events too, a wildcard subscription needs no update when the catalogue grows.
- The function does not validate `filter` entries or check them against the catalogue. An empty `filter` matches nothing.
