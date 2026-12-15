---
source: scenarios/blank.ts
source_sha256: 7554604ad2acafbefa75f6a6938cb4908c494c7b9d590504a8a07280355f8088
context_sha256: 0d5f9e4af09e9584ac94f38626407cdd31b95e323ee53a6399103cafabadb5e2
generated_at: 2026-12-14T10:03:30.901739+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/blank.ts

## Purpose
Defines the `blank` scenario: harness infrastructure only. It seeds the access model, the named user accounts, and the `moduleFixtures` entries marked `baseline`, and nothing else. Behaviour e2e specs that create what they assert restore into this scenario instead of `furnished`.

## Key elements
- `seedBlank(): Promise<SeedOutcome[]>`: the only export. It seeds in two stages:
  1. `seedAccessModel()` runs first.
  2. `seedNamedUsersCollection()` and `runInWaves(asWaveEntries(baselineModuleFixtures()))` then run concurrently via `Promise.all`.

  It resolves to a flat array of `SeedOutcome`s: the users' outcomes followed by the baseline outcomes (`baseline.flat()`).

## Relationships
- `scenarios/index.ts`: its `SCENARIOS` registry reads `seedBlank`. The function is never called directly.
- `scenarios/access-model.ts`: provides `seedAccessModel`, which seeds roles and the tenant membership. This must finish before anything else, because nothing can resolve a caller until a tenant exists.
- `scenarios/users.ts`: provides `seedNamedUsersCollection`, which seeds the named accounts.
- `scenarios/module-fixtures.ts`: provides `baselineModuleFixtures` (the entries marked `baseline`) and `asWaveEntries` (converts them for the wave runner).
- `scenarios/waves.ts`: provides `runInWaves`, which executes the baseline fixture entries.
- `scenarios/seed.ts`: provides the `SeedOutcome` type (imported as a type from `@scenarios/seed`).

## Notes
- Deriving the baseline set from `module-fixtures.ts`, instead of listing it by hand, keeps `blank` in step with `furnished` without either scenario importing the other.
- The users and baseline fixtures run concurrently because neither reads the other's write.
