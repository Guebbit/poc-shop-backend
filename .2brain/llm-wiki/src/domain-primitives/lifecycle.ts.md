---
source: src/domain-primitives/lifecycle.ts
source_sha256: 29129755b4969bee0590daae565b0a06b2731cdcebc7834b3b72803732036da5
context_sha256: 951c3eb5d53426c7476499b25d12b6c1977485ea3a382c4bbcbb620307d52f21
generated_at: 2026-12-14T10:44:58.016441+00:00
model: claude-code:claude-sonnet-5-5
---

# src/domain-primitives/lifecycle.ts

## Purpose
Defines a module's lifecycle as a pure event table: named events, each with the statuses it may start from (`from`), the single status it lands on (`to`), and optionally which actors may trigger it. `defineLifecycle` validates the table and returns a small set of query functions. The event-based shape mirrors Solidus/Symfony Workflow and Google AIP-216's one-verb-per-transition. The table itself stays in TypeScript; the contract carries only the status enum and `actions` flags.

## Key elements
- `LifecycleEvent<TStatus, TActor>`: one event with `from`, `to`, and optional `actors`. If `actors` is absent, the table does not restrict who may make the event; the caller's keys decide.
- `LifecycleTable<TStatus, TEvent, TActor>`: the input, made of an `initial` status and an `events` record keyed by event name.
- `Lifecycle<TStatus, TEvent, TActor>`: the returned interface:
  - `initial`: the status every new thing starts at.
  - `allows(event, status, actor?)`: whether the event may be taken from the status, and by the actor when one is given.
  - `fromOf(event)` / `toOf(event)`: an event's `from` set and its target status.
  - `eventsFrom(status, actor?)`: the events allowed from the status, in table order.
  - `reachableFrom(status, actor?)`: the distinct statuses one event can reach, in table order.
  - `canTransition(from, to, actor?)`: whether some event moves `from` to `to`.
- `defineLifecycle(statuses, table)`: builds the lifecycle. `statuses` is the full list of real statuses, e.g. `Object.values(NoteStatus)`.

## Relationships
- The module lifecycles at `src/modules/delivery/domain/lifecycle.ts`, `src/modules/notes/domain/lifecycle.ts`, `src/modules/orders/domain/lifecycle.ts` and `src/modules/returns/domain/lifecycle.ts` are the neighbors that sit alongside this primitive in the graph. Each one defines a per-module lifecycle, and `defineLifecycle` is the builder meant for such tables.
- `tests/unit/domain-primitives/lifecycle.test.ts` tests the primitive directly.
- `src/modules/delivery/tests/unit/lifecycle.test.ts` and `src/modules/returns/tests/unit/lifecycle.test.ts` test the delivery and returns lifecycles.

## Notes
- `defineLifecycle` throws an `Error` when:
  - `initial` is not in `statuses`;
  - an event has an empty `from`;
  - an event's `from` or `to` names an unknown status;
  - an event's `to` is one of its own `from` statuses. Self-moves are therefore illegal by construction, so `canTransition(x, x)` is always false.
- Actor checks are permissive. If no actor is passed, or the event has no `actors`, the actor check passes.
- Event names are unique because they are object keys. The `Object.keys` result is cast to `TEvent[]`.
- `fromOf` returns the table's own `from` array and is suitable for something like a conditional write's `from` set.
