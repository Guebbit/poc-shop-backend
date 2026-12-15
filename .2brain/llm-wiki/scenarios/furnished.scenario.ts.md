---
source: scenarios/furnished.scenario.ts
source_sha256: 79652ea6f392e351e2fffd35c1d46e3bfaf2e4ee73b27a0878b179814a487011
context_sha256: 986038448edef55fdac63dce8a0fca6d3afce0cc0e59f768c2fe6f6be63c28a2
generated_at: 2026-12-14T10:04:48.609825+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/furnished.scenario.ts

## Purpose
Defines the `furnished` scenario: it seeds the access model plus every `moduleFixtures` fixture that still exists in the tree, as starting rows only (no history is driven). It is the fallback default in `scenarios/index.ts` when there is no `shop` scenario, so a repo cut without the shop still opens on every present module's fixtures. It is discovered by `npm run regenerate`.

## Key elements
- `seedFurnished` (internal): seeds the access model, then runs all `moduleFixtures` entries through `runInWaves`, and flattens the per-wave outcomes into a single `SeedOutcome[]`.
- `scenario` (exported): `{ seed: seedFurnished, subjects: {} }`. `scenarios/index.ts` registers it under the name `furnished`. It has no subjects.

## Relationships
- `./access-model`: `seedAccessModel()` runs first, because nothing can resolve a caller until a tenant exists to be a member of.
- `./module-fixtures`: provides `moduleFixtures` (the fixtures to seed) and `asWaveEntries` (adapts them for wave execution).
- `./waves`: `runInWaves` runs the fixtures in the fewest sequential waves that each entry's `after` graph allows.
- `@scenarios/seed`: supplies the `SeedOutcome` type returned by the seed function.
- `scenarios/shop.scenario.ts`: the preferred default. `furnished` is used only when that scenario is absent.

## Notes
- Seeded without being driven, catalogues have an empty shelf. No product carries stock, and each takes delivery from a flow run.
