---
source: scenarios/module-fixtures.ts
source_sha256: 6cadcd94cf4b6fe85ef9c2070c2c15639d5333dcac33f7f2cb1d4a2418ca5229
context_sha256: 26b40a56d32294b303a8963cc0ba49c52b170cc26f65bd5f07fba00324c3dda3
generated_at: 2026-12-14T10:05:38.480022+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/module-fixtures.ts

## Purpose
Defines the `shop` scenario's per-module fixture table and small helpers over it. It is separate from `scenarios/index.ts` so that `blank.ts` can read the table too, without the two files importing each other. `index.ts` builds both `blank` and `shop` from these entries.

## Key elements
- **`ModuleFixtureEntry`** (interface): one table entry.
  - `seed`: seeds the module's fixtures and returns `SeedOutcome[]`.
  - `after?`: names of other entries this one's write depends on. A name missing from the table is ignored (see `WaveEntry` in `./waves`).
  - `baseline?`: if true, `blank` also seeds this entry.
  - `driveHistoryEdit?`: a demo-history step, `(owner: Caller) => Promise<void>`, run by whichever scenario calls `Scenario.drive`.
- **`moduleFixtures`**: the table itself, taken from `moduleFixtureTable` in the generated `./module-fixtures.generated`. Per the comments, that table collects the `moduleFixture` export of each `scenarios/<module>.ts`, so adding or deleting a module file adds or removes its entry. It uses `satisfies Record<string, ModuleFixtureEntry>` rather than an annotation, so the literal keys are preserved.
- **`asWaveEntries(entries)`**: converts a fixture table, or a subset of one, into `Record<string, WaveEntry<SeedOutcome[]>>` by mapping `seed` to `run` and carrying `after` over. The result is the input for `runInWaves`/`waveOrder`.
- **`historyEdits()`**: returns every defined `driveHistoryEdit`, in table order.
- **`baselineModuleFixtures()`**: returns only the entries with `baseline` set. `blank.ts` runs these.

## Relationships
- `./waves`: provides `WaveEntry`, the shape `asWaveEntries` produces and the scheduler consumes.
- `scenarios/seed.ts`: provides `SeedOutcome`, the result type of `seed`.
- `scenarios/flows/client.ts`: provides `Caller`, the argument type of `driveHistoryEdit`.
- `scenarios/blank.ts`: uses the baseline subset (via `asWaveEntries`).
- `scenarios/index.ts`: builds `blank` and `shop` from these entries, per the file's header comment.
- `scenarios/flows/shop-history.ts` and `scenarios/furnished.scenario.ts`: neighbors in the graph. The file shows no direct interaction with them. The comments only say a scenario's drive runs the `historyEdits` steps.

## Notes
- The table holds only rows that exist before anyone uses the shop. Orders, payments, shipments, stock movements, reservations, carts and audit entries are deliberately left out, because they are what using the shop produces.
- `moduleFixtures` keeps its narrow literal type on purpose. The scenario check's compile-time assertion reads `keyof typeof moduleFixtures`. `historyEdits` and `baselineModuleFixtures` therefore widen it to `Record<string, ModuleFixtureEntry>` locally, so they can read fields that not every entry's literal type carries.
- The table is generated, so don't edit entries here. Change the owning module's `moduleFixture` export instead.
