---
source: src/modules/access/scripts/bootstrap-access.ts
source_sha256: 13720b5bba2b5a972df3e90dd472642d7397344ed138fd916fb47fed4e59a6c8
context_sha256: 5954195e5d521ec59fd8c59b1b15325db26f1173fc51810e2991668da0988834
generated_at: 2026-12-14T11:23:37.525542+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/scripts/bootstrap-access.ts

## Purpose
A deploy-time CLI script (`npm run tool -- access:bootstrap`) that gives a fresh production database its default site. It upserts the site keyed on the fixed `DEPLOYMENT_TENANT_ID`, so running it against an already-seeded database changes nothing. It is meant to run before `app`/`cron` start, as the `setup` service in `compose.production.yaml`.

## Key elements
- `main` — connects with `startJob()`, calls `accessService.bootstrapAccess('Default')`, then logs `Access model bootstrapped: site "<id>".` for the operator's records.
- `void runScript(undefined, main, stopDatabase)` — the entry point. It passes `undefined` because this is a deploy-time setup script, not a `docker/crontab` job. It passes `stopDatabase` as the cleanup step. The file notes that `runScript` never rejects and reports failure through `process.exitCode`.
- Side-effect imports at the top: `dotenv` config, then `mongoose-boot`. `mongoose-boot` must come before any model loads, because Mongoose defaults are read at schema build.

## Relationships
- `scripts/run-script.ts` — supplies `runScript`, which wraps `main` and handles failure and shutdown.
- `src/infrastructure/config/dotenv.ts` — imported for its side effect of loading environment config.
- `src/infrastructure/runtime/mongoose-boot.ts` — imported for its side effect of setting Mongoose defaults before models load.
- `src/infrastructure/runtime/database.ts` — supplies `startJob` (connect) and `stopDatabase` (teardown).
- `src/modules/access/services/index.ts` — supplies `accessService`, whose `bootstrapAccess` performs the upsert.
- `src/infrastructure/adapters/logger.ts` — supplies `logger`, used for the success message.

## Notes
- Unlike `scenarios/apply.ts` (`scenario:apply`), this script has no `NODE_ENV` guard, because it is idempotent and safe in production. `scenario:apply` refuses to run under production because it is not idempotent in this way.
- No bootstrap step is needed for the preset roles. They are read from `shared/rules/authorization-roles.generated.yaml` at import and never stored.
- The import order is significant, so don't reorder it.
- See `docs/reference/ops.md#the-compose-stack` for the compose context.
