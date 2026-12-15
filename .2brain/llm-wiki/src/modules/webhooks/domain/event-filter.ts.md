---
source: src/modules/webhooks/domain/event-filter.ts
generated_at: 2026-12-14T14:52:37.882451+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/domain/event-filter.ts

## Purpose
Pure, I/O-free rule for deciding whether a published event matches a webhook subscription's filter. The rule is deliberately minimal: exact membership in the filter, or the `'*'` wildcard to opt into everything. There is no glob or prefix matching, because the public event catalogue (`GET /webhooks/events`) is small and flat, and callers can just list the events they want.

## Key elements
- `ALL_EVENTS` — the constant `'*'`. When present in a filter, it subscribes to every event the catalogue names, present or future.
- `matchesEventFilter(eventType, filter)` — returns a boolean: `true` if `filter` contains `ALL_EVENTS` or contains `eventType` exactly. `eventType` is the event being published (e.g. `order.paid`). `filter` is a `readonly string[]` holding the subscription's own `eventTypes`.

## Relationships
- `src/modules/webhooks/domain/index.ts` — a sibling in the domain module's folder and a graph neighbor. The file itself doesn't show how it is exposed there.
- `src/modules/webhooks/services/publish.ts` and `src/modules/webhooks/services/attempt.ts` — service-layer neighbors in the dependency graph. The file's content doesn't show how either uses it.
- `src/modules/webhooks/tests/unit/event-filter.test.ts` — the unit tests for this module.

## Notes
- Matching is case-sensitive, exact string equality (`Array.prototype.includes`). `order.*` or other prefixes are treated as literal strings, not patterns.
- `'*'` only matches when it appears as its own filter entry.
- An empty filter matches nothing.
- The file has no validation that `eventType` or filter entries exist in the catalogue.
