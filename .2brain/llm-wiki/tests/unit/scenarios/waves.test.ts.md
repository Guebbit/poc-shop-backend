---
source: tests/unit/scenarios/waves.test.ts
source_sha256: cf1c16b2f6a0e8185afdf63da9ecaf20f6881b8492a1bf6e0e04aa66b4276831
context_sha256: 73969c7a52d4757000adc3145ded742113bfd2432403514701260caa55fdb0f3
generated_at: 2026-12-14T16:36:39.156314+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/waves.test.ts

## Purpose
Unit tests for `scenarios/waves.ts`, the generic `after`-graph scheduler that `scenarios/module-fixtures.ts` uses to seed `products` after `locales`. The tests use no database: they exercise a pure ordering function over hand-made entries, in the same spirit as `check.test.ts` feeding `check.ts` a hand-made subject map.

## Key elements
- `recording(log, name, after?)`: test helper that builds a `WaveEntry<string>`. Its `run` pushes `name` onto a shared `log` array and resolves to `name`. The optional `after` lists dependencies.
- `describe('waveOrder')`: checks the grouping of entries into waves:
  - An entry with no dependencies lands in the first wave.
  - A dependent entry lands in the wave after its dependency (`[['locales'], ['products']]`).
  - Independent entries share one wave.
  - An `after` name that is not in the table is ignored.
  - A cycle throws an error naming every entry stuck in it (matches `/a, b|b, a/`).
- `describe('runInWaves')`:
  - A later wave runs only after the earlier one has settled, verified through the order of the shared log.
  - Results from all waves are flattened into one array in wave order (`['locales', 'products']`).

## Relationships
- Imports `runInWaves`, `waveOrder` and the `WaveEntry` type from `@scenarios/waves` (`scenarios/waves.ts`), the only module under test.

## Notes
- The "absent `after` name" case is the property the tests call out: removing `locales`' own entry must not require editing `products`' entry. A dependency on a name missing from the table counts as satisfied, not as a broken reference.
- The cycle test accepts either name order in the error message, so it does not depend on ordering.
