---
source: scenarios/waves.ts
source_sha256: dcbb4c22bd920ffd9cb160a9ab93f8aca9403a2c2adda1b52f9230c21895fbf3
context_sha256: 127c3b082fa7b0f909eeade626bceb5a878dc60b0ddff73db9c05d3044ef5a9d
generated_at: 2026-12-14T10:11:14.854003+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/waves.ts

## Purpose
Generic dependency-wave ordering for a named set of async steps. It lets `scenarios/module-fixtures.ts` seed `products` after `locales` without a hand-written special case. A dependency name that isn't a key of the set is ignored, so a dependency survives its target being deleted without any edit to the dependent entry.

## Key elements
- `WaveEntry<T>` (interface): one named step.
  - `run: () => Promise<T>` does the work once everything it waits for has settled.
  - `after?: readonly string[]` names other entries in the same set that must settle first.
- `waveOrder(entries)`: groups entry names into waves, returned as `string[][]`.
  - Each wave holds the entries whose dependencies are all already done or aren't keys of `entries`.
  - Each wave waits for all earlier waves.
  - It throws an `Error` (`scenario wave order: a cycle involves ...`) when no entry is ready, meaning `after` forms a cycle.
- `runInWaves(entries)`: runs the waves from `waveOrder` and returns every step's result as one flat `T[]`.
  - Steps run concurrently within a wave (`Promise.all`) and sequentially across waves.

## Relationships
- `scenarios/module-fixtures.ts` is the stated consumer. It uses this ordering to seed `products` after `locales`.
- `tests/unit/scenarios/waves.test.ts` is the unit test for this module.
- `scenarios/blank.ts` and `scenarios/furnished.scenario.ts` are graph neighbors. Nothing in this file shows how they use it.

## Notes
- Results from `runInWaves` are in wave order, but the order within a wave is not guaranteed to match the `entries` order.
- A dangling `after` name is inert, not an error. A typo in a dependency name is therefore silently ignored rather than reported.
- Only cycles raise an error. `waveOrder` itself runs no steps and has no side effects.
- `runInWaves` is written as a plain `for` loop with `await` rather than a `.reduce()` chain, for readability.
