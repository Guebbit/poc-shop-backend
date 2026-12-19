---
<<<<<<< HEAD
generated_at: 2026-12-15T06:48:09.258441+00:00
=======
generated_at: 2026-12-19T06:40:03.714938+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# Repository Overview

<<<<<<< HEAD
This is a TypeScript application with a modular backend, a Docker-based deployment setup and a built-in observability stack. The file list shows about 3,170 files. This page is inferred from file paths and the dependency graph only, so check domain details against the docs listed below.

## Main areas

- **`src/`: application code**
  - `src/modules/<name>/` holds feature modules. `users` and `products` are visible in the graph, and each has its own `tests/factories.ts`.
  - `src/infrastructure/` holds shared plumbing: `http/response.ts` (the HTTP response helper, linked from about 318 files) and `adapters/logger.ts` (the logger, linked from about 288 files).
  - `src/types/index.ts` is the most connected file (about 670 links). It holds shared types used across the codebase.
- **`tests/`: test support**
  - `tests/support/` provides shared helpers: `setup-test-db.ts`, `environment.ts`, `callers.ts`, `http.ts` and `api.ts`. Hundreds of tests import them. Tests appear to run against a real test database, but I haven't confirmed that.
- **`docker/` and `compose*.yaml`: runtime and operations**
  - Compose files: `compose.yaml`, `compose.override.yaml`, `compose.production.yaml` and `compose.backup-server.yaml`.
  - **MongoDB:** `mongo-entrypoint.sh`, `mongo-init.js` and `mongo-rs-init.sh` suggest a MongoDB replica set.
  - **Deployment:** `deploy.sh`, `deploy-prune.sh`, `boot-check.sh` and `ensure-deps.sh`.
  - **Drills:** `deploy-drill.sh`, `dependency-drill.sh`, `helpdesk-drill.sh` and `drill-lib.sh` look like rehearsals of operational procedures.
  - **Backups:** `docker/backup/` has backup, restore-drill and maintenance scripts, plus a server-side maintenance script.
  - **Proxy:** `docker/proxy/` has a config validation script.
  - **Helpdesk:** `docker/zammad/` suggests a Zammad helpdesk service.
  - **E2E:** `e2e-media-rig.sh` suggests a media rig for end-to-end tests.
- **`docker/observability/`: monitoring**
  - Prometheus: configs, scrape configs, and alert and infra rules with rule tests.
  - Loki: app and Faro rules.
  - Tempo and an OpenTelemetry collector.
  - Grafana provisioning, Alertmanager (templated and rendered by script), Gatus uptime checks, and Umami analytics initialization.
  - `validate-configs.sh` and the `*-test.sh` scripts check these configs.
- **`docs/`: documentation site**
  - A VitePress site (`docs/.vitepress/`) with a Mermaid diagram component.

## How the pieces relate

Feature modules in `src/modules/*` build on `src/infrastructure/*` and `src/types`. Their tests build on `tests/support/*` and per-module factories. The `docker/` and compose files package and operate the application with its database, backups and observability. The docs site describes all of it.

## Where to start reading

1. `README.md`, then `INSTALL.md` for setup.
2. `ARCHITECTURE.md` for the intended design.
3. `CLAUDE.md` and `CONTRIBUTING.md` for conventions and workflow.
4. `src/types/index.ts`, `src/infrastructure/http/response.ts` and `src/infrastructure/adapters/logger.ts`, the most widely shared code.
5. One module, such as `src/modules/users/`, with its `tests/` and `tests/support/`, to see how a feature is built and tested.
6. `compose.yaml`, `compose.production.yaml` and `docker/deploy.sh` for operations.
7. `SECURITY.md` for security policy.
=======
This appears to be a TypeScript backend application. It is organized into feature modules on a shared infrastructure layer. It ships with Docker-based deployment, backup, and observability tooling and a VitePress documentation site. This page is inferred from the file list and dependency graph, so details beyond that are unverified.

## Main areas

**Application code (`src/`)**
- `src/modules/<name>/` holds feature modules. `src/modules/users/tests/factories.ts` shows that tests live inside each module. `docs/modules/access.md` indicates at least an "access" module is documented.
- `src/infrastructure/` holds shared plumbing:
  - `adapters/logger.ts`, imported by about 200 files.
  - `http/response.ts`, the HTTP response helper, imported by about 164 files.
  - `i18n/`, which handles internationalization.
- `src/types/index.ts` holds shared types and is the most connected file (263 dependents).

**Tests (`tests/support/`)**
- Shared helpers include `setup-test-db.ts`, `environment.ts`, `http.ts`, `api.ts` and `stub.ts`.
- They suggest tests run against a real database and call the API over HTTP.

**Container and ops tooling (`compose*.yaml`, `docker/`)**
- `compose.yaml`, `compose.override.yaml`, `compose.production.yaml` and `compose.backup-server.yaml` define the environments.
- MongoDB setup is in `docker/mongo-entrypoint.sh`, `mongo-init.js` and `mongo-rs-init.sh`. The `mongo-rs-init.sh` name suggests a replica set.
- `docker/deploy*.sh`, `boot-check.sh` and `ensure-deps.sh` cover deployment and startup checks.
- `docker/backup/` has backup, maintenance and restore-drill scripts.
- Several `*-drill.sh` scripts and `drill-lib.sh` suggest routine rehearsal of deploy, dependency and restore procedures.
- `docker/observability/` holds config for:
  - Prometheus, with alert rules and rule tests.
  - Loki, with app and Faro rules.
  - Tempo.
  - an OpenTelemetry collector.
  - Grafana datasources and dashboards.
  - Alertmanager, with a render script and route tests.
  - Gatus, for status checks.
  - Umami, for analytics.
  - `validate-configs.sh`, which checks these configs.
- `docker/proxy/validate-configs.sh` validates the reverse-proxy config.
- `docker/.hadolint.yaml` configures Dockerfile linting.

**Documentation**
- Root docs are `README.md`, `ARCHITECTURE.md`, `INSTALL.md`, `CONTRIBUTING.md`, `SECURITY.md` and `CLAUDE.md`.
- `docs/` is a VitePress site (`docs/.vitepress/`, with a Mermaid diagram component). Per-module pages are under `docs/modules/`.

## How the pieces relate

- Modules in `src/modules/` build on `src/infrastructure/` (logging, HTTP responses, i18n) and `src/types`.
- Tests reuse `tests/support/` helpers and per-module factories.
- The compose files and `docker/` scripts package, deploy, back up and monitor the application.
- `docs/` describes all of the above.

## Where to start reading

1. `README.md`, then `ARCHITECTURE.md`, for the overall design.
2. `INSTALL.md` and `CONTRIBUTING.md` for setup and workflow. `CLAUDE.md` has guidance for AI assistants.
3. `docs/modules/*.md`, then the matching `src/modules/<name>/`, for a feature area.
4. `src/infrastructure/` and `src/types/index.ts` for shared conventions.
5. `tests/support/` and a module's `tests/factories.ts` to see how tests are written.
6. `compose.yaml` and `docker/` for how the stack is run, deployed, backed up and observed.
>>>>>>> core
