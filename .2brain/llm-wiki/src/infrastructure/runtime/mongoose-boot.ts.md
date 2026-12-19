---
source: src/infrastructure/runtime/mongoose-boot.ts
source_sha256: 11b4f58dccabf6ddd68d571827b8a55d92349aa2be0ea5510f3e844f2f15774d
context_sha256: b41d6059d129481e5e50a5167503b99dbb8145759af3bff492fe879ef79b3fb1
generated_at: 2026-12-19T11:05:26.863639+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/mongoose-boot.ts

## Purpose
A side-effect-only module that applies the project's Mongoose defaults at import time. Entry points import it as their first project import so the defaults are in place before any model module is evaluated. ES imports are hoisted, so calling `applyMongooseDefaults()` after the imports would be too late.

## Key elements
- **Module body**: imports `applyMongooseDefaults` from `./mongoose-defaults` and calls it immediately.
- **Exports**: none. It is imported only for its side effect.

## Relationships
- **`mongoose-defaults.ts`**: provides `applyMongooseDefaults`, which holds the actual defaults logic. This file only triggers it.
- **Entry points**: these import it for the side effect.
  - App and worker: `src/main.ts`, `src/serve.ts`, `src/worker.ts`.
  - Scenarios: `scenarios/apply.ts`, `scenarios/run-live.ts`, `scenarios/run-server.ts`.
  - DB and ops scripts: `scripts/db/sync-indexes.ts`, `scripts/ops/reapply-erasures.ts`, `scripts/ops/reencrypt.ts`, `scripts/ops/run-job.ts`, `scripts/ops/zammad-replay-erasures.ts`, `scripts/ops/zammad-setup.ts`.
  - Module bootstrap scripts: `src/modules/access/scripts/bootstrap-access.ts`, `src/modules/tax-rules/scripts/bootstrap-tax-rules.ts`.

## Notes
- Import order matters. It must be the first project import of an entry point, ahead of any import that pulls in model modules.
- Don't replace the import with a call placed after the imports. Hoisting makes that run too late.
