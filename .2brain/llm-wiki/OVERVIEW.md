---
generated_at: 2026-12-14T16:53:59.936625+00:00
model: claude-code:claude-sonnet-5-5
---

# Repository Overview

This is a large TypeScript application with its own Docker-based deployment, backup and observability tooling. The evidence below comes from file names and the dependency graph only, so details beyond that should be checked in the docs listed under "Where to start reading".

## What it appears to do

- **Application code** lives under `src/`, split into feature modules (for example `src/modules/users` and `src/modules/products`). Shared infrastructure sits in `src/infrastructure/` (HTTP responses in `http/response.ts`, a logger in `adapters/logger.ts`), and shared types in `src/types/index.ts`.
- **Data store:** MongoDB, run as a replica set (`docker/mongo-entrypoint.sh`, `mongo-init.js`, `mongo-rs-init.sh`).
- **Deployment:** Docker Compose files for base, override, production and a separate backup server (`compose*.yaml`), plus deploy scripts (`docker/deploy.sh`, `deploy-prune.sh`).
- **Operations tooling:**
  - Backup, maintenance and restore-drill scripts in `docker/backup/`.
  - Drill scripts for deploy, dependency and helpdesk checks (`docker/*-drill.sh`, `drill-lib.sh`).
  - Config validation scripts for the observability stack and the proxy.
- **Observability stack**, with configs in `docker/observability/`:
  - Prometheus (scrape configs, alert rules and rule tests).
  - Loki (including Faro frontend rules).
  - Tempo and an OpenTelemetry collector.
  - Grafana provisioning.
  - Alertmanager templating.
  - Gatus (status checks).
  - Umami (analytics).
- **Helpdesk:** a Zammad-related setup (`docker/zammad/postgres-init.sh`) and a helpdesk drill.
- **Documentation site:** a VitePress site in `docs/.vitepress/` with Mermaid diagram support.

## How the areas relate

```
src/modules/*  ──uses──>  src/infrastructure/* , src/types
      ▲
tests/support/* (DB setup, HTTP/API callers, environment) + per-module tests/factories
      
compose*.yaml ──runs──> app + MongoDB + observability + proxy + backup
docker/*.sh   ──deploy, drill, validate, back up──> the above
docs/         ──documents──> all of the above
```

- Tests are heavily shared. `tests/support/setup-test-db.ts`, `environment.ts`, `callers.ts`, `http.ts` and `api.ts` are each imported by 200–500 files. The module factories (`src/modules/users/tests/factories.ts`, `src/modules/products/tests/factories.ts`) are also widely reused.
- `src/types/index.ts` is the most connected file (675 files), followed by `src/infrastructure/http/response.ts` (320) and `src/infrastructure/adapters/logger.ts` (290).

## Where to start reading

1. `README.md`, then `INSTALL.md` for setup.
2. `ARCHITECTURE.md` for the intended structure.
3. `CLAUDE.md` and `CONTRIBUTING.md` for conventions and workflow.
4. `src/types/index.ts` and `src/infrastructure/http/response.ts`, then one module such as `src/modules/users`.
5. `tests/support/` to see how tests are set up.
6. `compose.yaml` and `docker/` for runtime, backup and observability.
7. `SECURITY.md` for the security policy.
