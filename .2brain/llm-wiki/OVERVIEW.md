---
generated_at: 2026-12-19T12:52:06.266972+00:00
model: claude-code:claude-sonnet-5-5
---

# Repository Overview

This is a large TypeScript application. It has a modular backend under `src/`, a big test suite, and extensive Docker-based operations tooling. The documented set is about 3,200 files. This page is inferred from file names and the dependency graph, so details are unconfirmed until you read the linked docs.

## What it appears to do

- **Application code** is organised as domain modules under `src/modules/` (the evidence shows `users` and `products`). Each module has its own `tests/` folder with factories.
- **Shared infrastructure** lives in `src/infrastructure/`. It includes HTTP response helpers (`http/response.ts`) and adapters such as the logger (`adapters/logger.ts`).
- **Shared types** are in `src/types/index.ts`, the most widely imported file (692 dependents).
- **MongoDB** is the database. The Mongo scripts (`docker/mongo-entrypoint.sh`, `mongo-init.js`, `mongo-rs-init.sh`) suggest a replica-set setup.
- **A helpdesk** is bundled, going by `docker/zammad/` and `helpdesk-drill.sh`.
- **Operations tooling** is extensive:
  - Compose files for base, override, production and backup-server setups.
  - Deploy scripts: `deploy.sh`, `deploy-prune.sh`, `deploy-drill.sh`.
  - Backup and restore scripts under `docker/backup/`, including restore drills and maintenance.
  - Config validation scripts, plus boot, dependency and E2E media rig scripts.
- **Observability** is under `docker/observability/`:
  - Prometheus, with alert rules and rule tests.
  - Loki, with app and Faro rules. Faro suggests browser-side telemetry.
  - Tempo, the OpenTelemetry collector, Alertmanager and Grafana.
  - Gatus for status checks.
  - Umami for analytics.
- **Documentation** is a VitePress site in `docs/.vitepress/`, with Mermaid diagram support.

## How the pieces relate

- Domain modules depend on `src/types`, `src/infrastructure` (HTTP and logging) and, for tests, shared helpers.
- `tests/support/` holds the shared test harness. Its files have very high fan-in:
  - `setup-test-db.ts` (504 dependents)
  - `environment.ts`
  - `callers.ts`
  - `http.ts`
  - `api.ts`
- Per-module `tests/factories.ts` files supply test data. The users and products factories are the most widely used.
- The `compose*.yaml` files and the `docker/` scripts package, deploy, back up and monitor the app. The observability configs are validated by scripts in the same folders.

## Where to start reading

1. `README.md` for the overview, then `INSTALL.md` for setup.
2. `ARCHITECTURE.md` for the intended system design.
3. `CLAUDE.md` and `CONTRIBUTING.md` for conventions and workflow guidance. `SECURITY.md` covers security policy.
4. `src/types/index.ts` and `src/infrastructure/http/response.ts` for the shared core.
5. One module, such as `src/modules/users/`, together with its `tests/` folder and `tests/support/` helpers, to see the module and test patterns.
6. `compose.yaml`, then `compose.production.yaml` and `docker/deploy.sh`, to understand runtime and deployment.
7. `docker/observability/` and `docker/backup/` when working on monitoring or backup and restore.
