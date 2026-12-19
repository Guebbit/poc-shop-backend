---
source: scenarios/waves.ts
source_sha256: dcbb4c22bd920ffd9cb160a9ab93f8aca9403a2c2adda1b52f9230c21895fbf3
context_sha256: 4719d30f90323f650b8db2cf11aaacb8e940a3e44ba469c46b7718f945cccd6a
generated_at: 2026-12-19T10:36:35.315376+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/waves.ts

## Purpose
Generic dependency-wave ordering for a named set of async steps. It lets `scenarios/module-fixtures.ts` seed one module after another (e.g. `products` after `locales`) without a hand-written "this goes first" special case. A dependency named in `after` that isn't a key of the set is ignored. So a dependency survives its target's deletion: removing `locales` needs no edit to `products`' entry.

## Key elements
- `WaveEntry<T>` (interface): one step.
  - `run: () => Promise<T>` does the work once its dependencies have settled.
  - `after?: readonly string[]` names other steps in the same set that must settle first.
- `waveOrder(entries)`: groups entry names into waves, returned as `string[][]`.
  - Everything in one wave can start together.
  - Each wave waits for all earlier waves.
  - Throws an `Error` ("scenario wave order: a cycle involves …") when `after` forms a cycle, meaning no entry is ready while some remain.
- `runInWaves(entries)`: async. It runs the waves from `waveOrder` in sequence, with `Promise.all` inside each wave. It returns every step's result flattened into one `T[]`.

## Relationships
- `scenarios/module-fixtures.ts` is the consumer named in the module doc. It uses this ordering to seed modules such as `products` after `locales`.
- `tests/unit/scenarios/waves.test.ts` is the unit test file for this module.
- `scenarios/blank.ts`, `scenarios/furnished.scenario.ts` and `docs/understand/extension-points.md` are graph neighbors. This file's content shows no direct interaction with them.

## Notes
- A dependency whose name isn't a key of `entries` counts as already satisfied. Dangling `after` names are inert, not errors.
- Results come back in wave order. The order within a wave is not guaranteed to match the entry order.
- A step that rejects makes `Promise.all` reject, so `runInWaves` rejects. There is no per-step error handling.
- `runInWaves` uses a plain `for` loop with `await` rather than a `.reduce()` promise chain. This is deliberate and is for readability.
