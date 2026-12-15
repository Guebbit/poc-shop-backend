---
source: src/modules/webhooks/tests/unit/event-filter.test.ts
source_sha256: 215d0db70aa8916f4b459b65707778fb1829013d6a3ea98a16c2686f1659d7d1
context_sha256: a03d0c8a8cf9f98593c71d6efc52db26bda81accf8b628acc968da09755d91b5
generated_at: 2026-12-14T15:01:18.069927+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/unit/event-filter.test.ts

## Purpose
Unit tests for the event-filter rule, `matchesEventFilter`, which decides whether an event name is permitted by a webhook's list of subscribed event names. The file header points to `src/modules/webhooks/domain/event-filter.ts` as the implementation under test.

## Key elements
- `describe('matchesEventFilter')` contains four cases:
  - **Exact match:** `'order.paid'` against `['order.paid', 'order.shipped']` returns `true`.
  - **Absent name:** `'order.canceled'` against the same filter returns `false`.
  - **Wildcard:** a filter containing `ALL_EVENTS` returns `true` for `'payment.failed'` and `'anything.at-all'`.
  - **Empty filter:** `[]` returns `false`.

## Relationships
- Tests `matchesEventFilter` and uses the `ALL_EVENTS` wildcard constant, both defined in `src/modules/webhooks/domain/event-filter.ts`.
- Imports them through the `@modules/webhooks/domain` alias, which resolves to the domain barrel `src/modules/webhooks/domain/index.ts`. The tests therefore also depend on that module re-exporting both names.

## Notes
- The tests don't hard-code the wildcard string. They use the `ALL_EVENTS` constant, so they stay valid if its value changes.
- The tests only cover exact-name matching, the wildcard and the empty filter. They don't test pattern or prefix matching such as `order.*`.
