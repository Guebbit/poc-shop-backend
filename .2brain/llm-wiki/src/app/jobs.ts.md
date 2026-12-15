---
source: src/app/jobs.ts
source_sha256: 3094254976565341d2bea0749e55863b0387c460cf4f74fd7703103d64b4157b
context_sha256: 4d6898f1821637dc7b1057eaa1211d21bad3f6b3c1768976fcada61afec3aa39
generated_at: 2026-12-14T10:43:16.790591+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/jobs.ts

## Purpose
Declares the scheduled jobs that belong to no module: the quarantine (upload) reaper, the orphaned-image sweep, and the outbox backstop sweep. Jobs owned by a module are declared on that module's manifest (`AppModule.jobs`) instead. See `docs/reference/ops.md#scheduled-jobs`.

## Key elements
- `appJobs: readonly JobDeclaration[]` — the only export. Each entry spreads static metadata from `appJobData` (imported from `./jobs.generated`) and adds a `run` function:
  - `reapQuarantine` — resolves `quarantineRoot()`, computes a cutoff of `Date.now()` minus `NODE_QUARANTINE_RETENTION_HOURS * HOUR_MS`, calls `reapDirectory(root, cutoff, 'Quarantine')`, and logs `checked`/`reaped` counts. Sets `connectFirst: false`.
  - `reapOrphanedImages` — calls `reapOrphanedImages` with the image target names from `resolveImageTargets(enabledModules)`.
  - `sweepOutbox` — calls `relayOutbox()` and logs the result as `outbox: sweep finished`.

## Relationships
- `@kernel/registry` (`src/kernel/registry.ts`): supplies the `JobDeclaration` type and `resolveImageTargets`.
- `@kernel/outbox` (`src/kernel/outbox.ts`): `relayOutbox` is what the outbox job runs.
- `src/modules.ts`: `enabledModules` determines which image targets the orphan sweep covers.
- `src/infrastructure/adapters/logger.ts`, `filesystem.ts` (`reapDirectory`), `config.ts` (`imageConfig`), `image-store.ts` (`quarantineRoot`), and `orphaned-images.ts` (`reapOrphanedImages`): the adapters the job bodies call.
- `src/domain-primitives/time.ts`: `HOUR_MS`.
- Neighbors such as `scripts/docs/generate-jobs.ts` and `scripts/ops/run-job.ts` are likely the doc generator and a manual job runner. The file content does not show how they use it.
- Tests: `tests/cross-cutting/scheduled-jobs.test.ts` and `tests/integration/ops-outbox-sweep-job.test.ts`.

## Notes
- `connectFirst: false` on the quarantine reaper: the sweep itself never touches Mongo, only the outcome record does.
- The quarantine retention window is meant to be long enough that a broker outage across a normal maintenance window loses nothing.
