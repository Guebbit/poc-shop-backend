---
source: tests/unit/domain-primitives/lifecycle.test.ts
source_sha256: 5c1b40fe731d7dd0b0896e005024d4ebd8a910f8e71a4d4b57d1f87c255966e2
context_sha256: 96027702d890da8f002eb600481ceadb5196766caec147431f0f61588b3872c0
generated_at: 2026-12-14T16:10:37.204843+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/domain-primitives/lifecycle.test.ts

## Purpose
Unit tests for the `defineLifecycle` primitive. They use a small made-up status set (`draft`, `live`, `gone`) so the primitive is exercised independently of any real module's statuses.

## Key elements
- `STATUSES` / `Status`: the fake status set (`draft`, `live`, `gone`) and its union type.
- `table`: the lifecycle definition under test, with initial status `draft` and three events:
  - `publish`: `draft` → `live`, actors `staff`.
  - `retire`: `draft` or `live` → `gone`, actors `staff` and `system`.
  - `revive`: `gone` → `draft`, with no actors listed.
- `lifecycle`: the result of `defineLifecycle<Status, event names, 'staff' | 'system'>(STATUSES, table)`.
- `build(events, initial = 'draft')`: returns a thunk that calls `defineLifecycle` with loose string types. The tests use it to check that invalid tables are rejected.
- `describe('defineLifecycle')` cases:
  - **Table lookups:** `initial`, `fromOf`, `toOf` and `allows` return what the table says.
  - **Table order:** `eventsFrom` and `reachableFrom` list their results in table order.
  - **Actor narrowing:** `allows` and `eventsFrom` filter by actor when an event names its actors. An event with no actors (`revive`) is open to anyone.
  - **No self-moves:** `canTransition(status, status)` is always `false`. `draft` → `live` is `true` and `live` → `draft` is `false`.
  - **Invalid tables:** construction throws for an unknown `to` status, an unknown `from` status, an unknown initial status, an empty `from`, and a `to` that is also in the event's own `from`.

## Relationships
Imports `defineLifecycle` from `@domain-primitives/lifecycle`, which resolves to `src/domain-primitives/lifecycle.ts`. That file is the only code under test here.

## Notes
- The error assertions match message substrings: `unknown "nowhere"`, `unknown "ghost"`, `unknown initial "ghost"`, `has no from` and `lands inside its own from`. Changing the error wording in the source will break these tests.
- `table` is declared `as const`, so event names and statuses are typed literals. `build` deliberately drops this typing to pass invalid values.
- The `reachableFrom('draft')` expectation is `['live', 'gone']`, so each target status appears once even when several events reach it.
