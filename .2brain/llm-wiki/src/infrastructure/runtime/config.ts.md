---
source: src/infrastructure/runtime/config.ts
source_sha256: 8392b875dab00db50f8c8237011ca66548aaecbdbe3b5dc9162538f6cf078aa3
context_sha256: c4185fb62f711a435999df46bbfe0826fd4e361b6f4b8ba0cd6aa0103c202922
generated_at: 2026-12-14T11:14:40.406891+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/config.ts

## Purpose
Declares the process's own configuration: which environment it runs in, how it names and logs itself, where it listens, where its database is, and its tracing endpoint. It also provides the single definition of "relaxed" (non-deployment) environment that safety behaviours key off.

## Key elements
- `nodeEnvironmentConfig`: reads `NODE_ENV` as a verbatim text value, so a stray space or typo stays strict.
- `loggingConfig`: `NODE_SERVICE_NAME` (default `api`), `NODE_LOG_LEVEL` (a winston level), and `NODE_LOG_PERSONAL_FIELDS` (default `hash`).
- `serverConfig`: `NODE_PORT` (default 3000), `NODE_WORKER_PORT` (default 3010), `NODE_WORKER_ROLE` (default `standard`), `NODE_HOST`, `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS` (default 15000) and `NODE_SHUTDOWN_DELAY_MS` (default 0).
- `databaseConfig`: MongoDB settings. These are `NODE_DB_URI`, `NODE_DB_PASSWORD` (marked sensitive), host (default `127.0.0.1`), port (default 27017), name (default `boilerplate-node-backend`) and `NODE_MONGO_MAX_TIME_MS` (default 5000).
- `tracingConfig`: `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`, `NODE_OTEL_EXPORTER_OTLP_HEADERS` (sensitive) and `NODE_TRUSTED_INGRESS` (flag, default false).
- `WORKER_ROLES` / `WorkerRole`: `'standard' | 'heavy'`. `standard` takes the light and external jobs, and `heavy` takes the heavy ones.
- `PERSONAL_FIELD_MODES`: `hash`, `redact` and `plain`.
- `nodeEnvironment()`: returns the raw `NODE_ENV`, or `undefined` if unset.
- `isTestEnvironment()`: true when `NODE_ENV === 'test'`.
- `isRelaxedEnvironment()`: true only when `NODE_ENV` is exactly `development` or `test`. It delegates to `isRelaxedIn`.

## Relationships
- Builds every config block with `defineConfig` and `isRelaxedIn` from `src/infrastructure/config/define.ts` and with the `choice`, `flag`, `int` and `text` field builders from `src/infrastructure/config/fields.ts`.
- `src/infrastructure/adapters/logger.ts` reads this file. That is why it uses relative imports only: the logger is on jest's `globalSetup` import chain, where the `@infrastructure` alias does not resolve.
- `src/infrastructure/adapters/job-kinds.ts` defines which jobs go to which worker role, and `WORKER_ROLES` mirrors that split. `src/infrastructure/adapters/queue.ts` and `src/infrastructure/adapters/job-drain.ts` are related neighbors in the job pipeline.
- The app and worker layer (`src/app.ts`, `src/app/config.ts`, `src/app/worker-process.ts`, `src/app/workers.ts`, `src/app/request-context.ts`, `src/app/error-handling.ts`, `src/app/development-doubles.ts`) and the `scenarios/` files (`scenarios/apply.ts`, `scenarios/support/live-guards.ts`) sit alongside it in the dependency graph. The file content itself doesn't show how each one uses it.

## Notes
- Fail closed: an unset `NODE_ENV`, `staging` or a typo gets the strict behaviour. The relaxed behaviour applies only to exactly `development` or `test`.
- `isTestEnvironment()` is the guard that keeps test suites from opening sockets or installing signal handlers.
- `NODE_OTEL_EXPORTER_OTLP_HEADERS` is meant for deployments that mount the headers as a secret file (`_FILE`).
- See `docs/operate/configuration.md#who-owns-what` and `docs/understand/security.md#one-environment-switch`.
