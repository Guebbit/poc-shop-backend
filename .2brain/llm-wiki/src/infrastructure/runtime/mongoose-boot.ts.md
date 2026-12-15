---
source: src/infrastructure/runtime/mongoose-boot.ts
source_sha256: 11b4f58dccabf6ddd68d571827b8a55d92349aa2be0ea5510f3e844f2f15774d
context_sha256: 71c5cc3bf67b1d536bebdd90445632b708efd0682a7b89b06210fc7d20f45a3a
generated_at: 2026-12-14T11:15:08.598786+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/mongoose-boot.ts

## Purpose
A side-effect-only module that calls `applyMongooseDefaults()` as soon as it is imported. Entry points import it first, so the Mongoose defaults are in place before any model module is evaluated. A plain call placed after the imports would run too late, because ES imports are hoisted above it.

## Key elements
- No exports. The module's only behavior is the top-level call `applyMongooseDefaults()`, imported from `./mongoose-defaults`.

## Relationships
- **`mongoose-defaults.ts`** holds the `applyMongooseDefaults` logic. This file only triggers it at import time.
- **Entry points** import this file for its side effect:
  - the application and worker entries (`src/main.ts`, `src/serve.ts`, `src/worker.ts`)
  - the scenario runners (`scenarios/apply.ts`, `scenarios/run-live.ts`, `scenarios/run-server.ts`)
  - the DB and ops scripts (`scripts/db/sync-indexes.ts`, `scripts/ops/reapply-erasures.ts`, `scripts/ops/reencrypt.ts`, `scripts/ops/run-job.ts`, `scripts/ops/zammad-replay-erasures.ts`, `scripts/ops/zammad-setup.ts`)
  - the access bootstrap script (`src/modules/access/scripts/bootstrap-access.ts`)
  - the test helper `tests/replicas/support/grant-role.ts`

## Notes
- It must be the **first project import** of an entry point. If it comes after any import that pulls in a model module, the defaults are applied too late.
- Calling `applyMongooseDefaults()` directly from an entry point's body does not work, because hoisted imports run before the call. A separate module avoids that.
