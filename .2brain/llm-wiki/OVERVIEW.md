---
generated_at: 2026-12-15T06:48:09.258441+00:00
model: claude-code:claude-sonnet-5-5
---

# Repository Overview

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
