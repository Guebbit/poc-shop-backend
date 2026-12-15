---
source: src/infrastructure/config/dotenv.ts
generated_at: 2026-12-14T10:53:47.552758+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/dotenv.ts

## Purpose
A side-effect-only module that loads `.env` from the working directory into `process.env` and then tells the config store to re-read the environment. Entry points import it first so the store never freezes a snapshot of `process.env` that lacks `.env` values.

## Key elements
- `import 'dotenv/config'`: loads `.env` into `process.env`. Per dotenv's own rule, it skips keys that are already set.
- `refreshEnvironment()` (imported from `./store`): called once at module load. It re-takes the environment snapshot in case the store already read `process.env` before `.env` was loaded.
- The file has no exports.

## Relationships
- `./store` (`src/infrastructure/config/store.ts`): the only code dependency. This file calls its `refreshEnvironment`. The store reads `process.env` once, which is why the refresh is needed.
- `src/app.ts`, the scenario scripts (`scenarios/apply.ts`, `scenarios/run-live.ts`, `scenarios/support/development-doubles.ts`, `scenarios/tools/generate-seed-images.ts`), the DB scripts (`scripts/db/cache-clear.ts`, `sync-indexes.ts`, `sync-media.ts`) and the ops scripts (`scripts/ops/check-config.ts`, `reapply-erasures.ts`, `reencrypt.ts`, `run-job.ts`, `zammad-replay-erasures.ts`, `zammad-setup.ts`): these are the graph neighbors, and they import this module for its side effect.

## Notes
- Import order matters. The module header says to import it first in an entry point, before anything reads the config store.
- Shell-set environment variables always win over `.env` values; this file never overrides them.
- Further background is in `docs/operate/configuration.md#read-once-override-on-top`.
