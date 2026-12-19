---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/modules/observability/
files: 44
updated: 2026-12-19T12:56:18.405304+00:00
---

# src/modules/observability/

## Purpose

The observability module is the operator-facing view of the running service. It exposes detailed health, a JSON metrics overview, a live Server-Sent Events (SSE) metrics stream, the Prometheus scrape endpoint, and an incident audit log. It also owns the Prometheus alert rules and the `dependency_up` gauge that those alerts rely on.

## Key parts

- **Wiring and public surface**
  - `module.ts` is the manifest entry. It registers routes, config and locales with the kernel, and collects the totals other modules contribute to the overview.
  - `routes.ts` is the route table, mounted at `/observability`. Guards are chosen per route. `/events` and `/metrics` can't carry the normal admin JWT, because they are called by a browser `EventSource` and a Prometheus scraper. The other three routes use the standard admin auth chain.
  - `index.ts` is the barrel that sibling modules may import from.
  - `config.ts` holds the scrape credential and the Loki/Faro sink settings.
  - `audit.ts` registers the module's audit action by augmenting infrastructure's `AuditActionMap`. The action covers a scrape with the wrong bearer token.
- **Controllers** (`controllers/`)
  - There is one controller per endpoint: `events`, `health`, `metrics`, `metrics/overview` and `audit`.
  - The controllers shape the HTTP response and leave payload building to services.
  - The overview controller reads domain counters from the shared prom-client registry by metric name, so the module doesn't import the domains it reports on.
  - The audit controller serves operator-visible incidents with pseudonymised addresses. It is the reason the module depends on `audit-logs`.
- **Services** (`services/`)
  - `observabilityService` in `services/index.ts` is the single entry point to the services.
  - `health.ts` builds the health payload. It is assembled from:
    - `dependency-health.ts`, which reads in-memory state for the database, cache and queue and does no I/O.
    - `job-health.ts`, which reads each job's last outcome from the `leases` collection.
    - `parked-jobs.ts`, which reads dead-letter depth from the broker.
  - `stream.ts` runs the SSE stream.
  - `process-snapshot.ts` gives the stream and the REST endpoints one consistent reading of memory and uptime.
  - `figures.ts` is the registry of totals that other modules contribute to the overview.
- **Metrics**
  - `metrics.ts` defines the `dependency_up` gauge.
  - `http-readback.ts` turns the shared HTTP metrics into request and error totals and approximate p50/p95 latency.
  - `metrics-scraper.ts` guards `/observability/metrics` with a static bearer credential.
- **Contracts, authorization and alerts (YAML)**
  - `openapi.yaml` and `asyncapi.yaml` describe the HTTP API and the SSE stream. The AsyncAPI file is a standalone document and also a slice that the bundler merges into the root contracts.
  - `authorization.yaml` defines a single platform-scope permission. `authorization-roles.yaml` assigns it to roles and audiences.
  - `alerts.yaml` holds the alert rules and `alerts.test.yaml` holds promtool-style tests for them. `npm run regenerate` merges both into the root files under `docker/observability/`.
- **Tests** (`tests/`)
  - `tests/unit/` has unit tests for the readiness fold, the `dependency_up` mapping, figures, health identity, job health, the overview controller, the scraper guard and the HTTP readback.
  - `tests/contract/` pins response shapes and the 401/403 refusal bodies.
  - `tests/integration/events-auth.test.ts` covers session-cookie auth on the event stream.

## How it connects

- **`src/infrastructure/`**: The module reads the shared HTTP metrics (`infrastructure/observability/metrics-http`) and the readiness state that the database, cache and queue each track. It also extends `AuditActionMap`.
- **`audit-logs`**: This module depends on it for the incident audit endpoint. The controller reads from it.
- **Other modules** (the account, notifications and users modules appear in the dependency graph):
  - These modules don't call into observability directly. They contribute totals through the figures registry (`AppModule.figures`), and the overview reads their counters from the shared prom-client registry by name. Per `index.ts`, nothing outside the module imports its services today.
  - The tests show a metrics-overview row that reads an `account` counter by name.
- **`scripts/` and `scripts/contracts/`**: `npm run regenerate` and the contract tooling merge this module's alerts, authorization roles, OpenAPI and AsyncAPI files into shared root files. `scripts/run-script.ts` writes the `leases` documents that `job-health.ts` reads.

## Where to start

- `module.ts` shows what the module exposes and how it is wired into the kernel. `routes.ts` shows which guard protects each endpoint.
- `services/health.ts`, then `services/stream.ts`, show how the main payloads are built and streamed.

## Connected modules
```mermaid
flowchart LR
    m_src_modules_observability["src/modules/observability/"]
    m_scripts["scripts/<br/>129 files"]
    m_scripts_contracts["scripts/contracts/<br/>47 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>168 files"]
    m_src_modules["src/modules/<br/>301 files"]
    m_src_modules_account["src/modules/account/<br/>220 files"]
    m_src_modules_notifications["src/modules/notifications/<br/>41 files"]
    m_src_modules_users["src/modules/users/<br/>97 files"]
    m_src_modules_observability --- m_scripts
    m_src_modules_observability --- m_scripts_contracts
    m_src_modules_observability --- m_src
    m_src_modules_observability --- m_src_infrastructure
    m_src_modules_observability --- m_src_modules
    m_src_modules_observability --- m_src_modules_account
    m_src_modules_observability --- m_src_modules_notifications
    m_src_modules_observability --- m_src_modules_users
    style m_src_modules_observability stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_scripts|scripts/]] · [[target-repo_scripts_contracts|scripts/contracts/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules|src/modules/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_notifications|src/modules/notifications/]] · [[target-repo_src_modules_users|src/modules/users/]]

## Files
- `src/modules/observability/alerts.test.yaml` — Promtool-style unit tests for the alert rules in `src/modules/observability/alerts.yaml`. The file holds test cases only. Per its header comment, `npm run regenerate` joins it into `docker/observability/prometheus.alert-rules.test.yaml`. The root file owns `rule_files` and the interval.
- `src/modules/observability/alerts.yaml` — Defines the observability module's Prometheus alert rules. `npm run regenerate` joins this file's groups into `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other groups belong to the root file.
- `src/modules/observability/asyncapi.yaml` — The observability module's AsyncAPI 3.0.0 document, describing the Server-Sent Events (SSE) stream served at `/observability/events`. It is a complete, standalone document, so it can be linted (`npm run lint:asyncapi:modules`) and read on its own. It is also a "slice": the bundler merges its server, channels, operations and components into the root contracts. The module owns these because it owns the route.
- `src/modules/observability/audit.ts` — Declares the audit action strings emitted by the observability module and registers them with the infrastructure layer. It does this by augmenting infrastructure's `AuditActionMap` type rather than editing infrastructure directly. The only action covers an attack on the scrape credential: a `/observability/metrics` scrape with the wrong bearer token.
- `src/modules/observability/authorization-roles.yaml` — Declares which permissions the observability module grants to each role and audience. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. Background is in `docs/understand/authorization-model.md`.
- `src/modules/observability/authorization.yaml` — Declares the authorization rules and rule sets for the `observability` module. It defines a single platform-scope permission covering health, metrics and the operational audit. Those concern the whole installation, not one tenant's content.
- `src/modules/observability/config.ts` — Declares the configuration for the `observability` module: the credential used to scrape the metrics endpoint, and the settings for which telemetry sinks (Loki, Faro) are wired.
- `src/modules/observability/controllers/get-observability-audit.ts` — Controller for `GET /observability/audit`. It returns a filtered, paged list of the platform's incident events (security refusals, failed sign-ins, worker failures), with each address pseudonymised. It is the one place the observability module reads beyond its own process snapshot, and the reason the module depends on `audit-logs`. It covers operator-visible incidents only. What a tenant's customers did is served by the admin's `GET /audit`.
- `src/modules/observability/controllers/get-observability-events.ts` — Express controller for `GET /observability/events`. It opens the Server-Sent Events stream for observability metrics and wires the stream's periodic permission recheck to the same cookie-based authorization that admitted the request. The stream itself lives in the observability service.
- `src/modules/observability/controllers/get-observability-health.ts` — Express controller for `GET /observability/health`, the detailed, authenticated readiness view (backing services, telemetry wiring, process resources, per-job outcomes). It does not build the payload itself; it calls the observability service and shapes the HTTP response.
- `src/modules/observability/controllers/get-observability-metrics-overview.ts` — Express controller for `GET /observability/metrics/overview`. It gathers HTTP, auth, database, and process figures into one `ObservabilityMetricsSummary` and returns it through `successResponse`. Domain counters are read from the shared prom-client registry by metric name, not by import, so the observability module doesn't depend on the domains it reports on.
- `src/modules/observability/controllers/get-observability-metrics.ts` — Express controller for `GET /observability/metrics`, the Prometheus scrape endpoint. It replies with the metrics exposition text. If collection fails, it replies with a 500 in the same content type. Prometheus marks a scrape as failed (`up` = 0) from a non-200 status alone and never reads the body. The shared content type keeps the response consistent with the contract.
- `src/modules/observability/http-readback.ts` — Converts the shared HTTP metrics (request counter, error counter, duration histogram from `infrastructure/observability/metrics-http`) into the numbers published by `GET /observability/metrics/overview` and the SSE stream. These are overall request and error totals, plus approximate p50 and p95 latency in milliseconds.
- `src/modules/observability/index.ts` — Public barrel for the observability module. It is the only surface a sibling module may import from this module. It publishes the module's readiness and telemetry services, so a future caller would import them here and not through a deep import. According to the file's comment, nothing outside the module imports them today.
- `src/modules/observability/metrics-scraper.ts` — Express middleware that guards the Prometheus scrape endpoint (`GET /observability/metrics`) with a static bearer credential. Prometheus cannot hold a session, so the session/permission check (`read:ObservabilitySnapshot`) used by the module's other routes doesn't apply to it. The file sits beside the route it guards. It is not rate limiting, and it stays off the module's barrel because it is wiring, not published language.
- `src/modules/observability/metrics.ts` — Defines the `dependency_up` Prometheus gauge, which reports whether each backing service (`database`, `cache`, `queue`) is serving. It exists for the `DependencyUnavailable` alert. When Mongo is down, the job and outbox gauges stop reporting, so rules that read them go blind. This gauge is the signal that a dependency died. The module doc links to `docs/modules/observability.md#alert-rules`.
- `src/modules/observability/module.ts` — Manifest entry for the `observability` module, the operator-facing view of the running service: health, a metrics overview, the live SSE stream, the Prometheus scrape endpoint, and the audit trail. It wires the module's routes, config and locales into the kernel registry and collects the totals other modules contribute to the overview.
- `src/modules/observability/openapi.yaml` — OpenAPI 3.1.0 contract for the observability module (version `0.1.0`). It describes the module's operational endpoints (events stream, health, Prometheus metrics, JSON metrics overview, incident audit log) under a single `Observability` tag (`x-family: Core`). Shared responses, headers, parameters and the `Problem` schema are referenced from a shared root contract (`openapi.root.yaml`) outside this module.
- `src/modules/observability/routes.ts` — Route table for the operator dashboard's observability endpoints, exported as an Express `router` (mounted at `/observability`). Guards are chosen per route rather than shared: `/events` and `/metrics` are called by clients that can't carry the ordinary admin JWT (a browser `EventSource` and a Prometheus scraper), while the other three routes use the standard admin auth chain.
- `src/modules/observability/services/dependency-health.ts` — Reports the current readiness of every backing service (database, cache, queue) in one shared vocabulary. It backs `GET /observability/health` and is deliberately separate from liveness (`GET /livez`), so a degraded dependency never triggers a container restart. It does no I/O: each dependency already tracks its own state, so this only reads memory.
- `src/modules/observability/services/figures.ts` — Holds the module-level registry of "figures". These are the totals other modules contribute to the metrics overview (`AppModule.figures`). The file stores them after registration and reads them all to answer one overview request. It names no figure itself and imports no sibling module.
- `src/modules/observability/services/health.ts` — Builds the payload for `GET /observability/health`: dependency state, telemetry sink configuration, process and system resources, and each job's last outcome. It sits with the other observability services so the payload shape lives next to the readers it assembles, not in the controller that serves it.
- `src/modules/observability/services/index.ts` — Barrel file for the observability module's services. It gathers the service functions into a single `observabilityService` object, so the rest of the codebase uses one entry point instead of importing each service file.
- `src/modules/observability/services/job-health.ts` — Provides the job half of `GET /observability/health`. It reports the last observed outcome of every crontab job by reading each job's `leases` document. The `leases` documents are written by `scripts/run-script.ts` for every job. The one job also wrapped in `withLease` has its document written by that wrapper too. Unlike `dependency-health.ts`, this module does I/O (one `leases` query). No in-process copy records when a job last finished or whether it succeeded.
- `src/modules/observability/services/parked-jobs.ts` — Provides the queue half of `GET /observability/health`. It reports each worker queue's current dead-letter ("parked") depth, read live from the broker. It does real I/O, because a queue's parked count isn't held in this process's memory. This is the same reasoning `job-health.ts` gives for its `leases` query. It differs from `dependency-health.ts`, which does no I/O.
- `src/modules/observability/services/process-snapshot.ts` — Provides a single function that reads process memory and uptime together, so the SSE stream and two REST endpoints publish consistent numbers instead of each calling `process.memoryUsage()`/`process.uptime()` separately. All units are bytes (memory) and whole seconds (uptime).
- `src/modules/observability/services/stream.ts` — Pushes live process and HTTP metrics to dashboards over Server-Sent Events (SSE). SSE was chosen over WebSockets because the data flows one way (server to dashboard), it is plain HTTP with no protocol upgrade or extra dependency, and `EventSource` reconnects automatically.
- `src/modules/observability/tests/contract/api.contract.test.ts` — Contract tests for the `/observability` module's HTTP API. Its JSON endpoints (health snapshot, metrics overview, audit page) are assembled field by field rather than through a shared serializer, so they can drift from the spec unnoticed. These tests pin their shapes and the refusal bodies (401/403). `GET /events` is an endless SSE stream, read only up to its first event here. `stream.test.ts` owns the frame contents.
- `src/modules/observability/tests/integration/events-auth.test.ts` — Integration tests for the session-cookie authentication of `GET /observability/events`, the event stream. `EventSource` cannot set request headers, so the stream authenticates with the `__Host-session=` cookie. The tests check that forged and revoked cookies are refused. They also check that an already-open stream keeps working across a refresh rotation and closes once its session family is revoked.
- `src/modules/observability/tests/unit/dependency-health.test.ts` — Unit tests that pin the readiness "fold" in `services/dependency-health` with every dependency's state controlled. The contract suite can only check that the payload uses the four state words, since the actual values depend on the runner's `.env`. This file fixes the mapping itself, including two easy-to-invert cases: `disabled` must not degrade a service, and `connecting` must not read as broken.
- `src/modules/observability/tests/unit/dependency-up.test.ts` — Unit tests for the `dependency_up` Prometheus gauge. They pin down how the readiness vocabulary (`ready`, `unavailable`, `connecting`, `disabled`) maps to a gauge value of 1, 0, or no sample at all. The header comment notes that the `DependencyUnavailable` alert relies on this mapping.
- `src/modules/observability/tests/unit/figures.test.ts` — Unit tests for `readFigures`, the function that gathers the totals other modules contribute to the observability overview. The tests cover four cases: no figures registered, a figure that resolves to zero, a figure that rejects, and a figure that throws synchronously. The module doc says the actual keys and numbers belong to the contributing modules and are tested there.
- `src/modules/observability/tests/unit/get-observability-events.test.ts` — Unit tests for the `GET /observability/events` controller. They verify that the handler passes the raw Express response, the authenticated caller's id, and a permission-recheck callback to the SSE metrics streamer, and that it writes nothing to the response itself. The recheck matters because a long-lived stream has no "next request" on which a revoked caller would otherwise lose access.
- `src/modules/observability/tests/unit/get-observability-metrics.test.ts` — Unit tests for the `GET /observability/metrics` Prometheus scrape handler (`getObservabilityMetrics`). They cover the success path and a failed collection. On failure, the handler must still answer with a valid empty exposition body rather than an error page, because a scraper would otherwise log a format error on top of the outage.
- `src/modules/observability/tests/unit/health-identity.test.ts` — Unit tests for the identity fields of the `GET /observability/health` payload: `environment` and `service`, which say which process answered. The tests exercise `buildObservabilityHealth()` and check only those two fields.
- `src/modules/observability/tests/unit/http-readback.test.ts` — Unit tests for the HTTP metrics readback helpers in `src/modules/observability/http-readback.ts`. They cover the pure histogram percentile calculation and the end-to-end latency percentile readback of metrics recorded through the HTTP metrics infrastructure.
- `src/modules/observability/tests/unit/job-health.test.ts` — Unit tests for `jobHealth`, the job half of `GET /observability/health`. The suite guards a wire-shape guarantee: `leases` stores `lastSuccessAt` as a `Date`, while the `ObservabilityHealth.jobs` contract declares an ISO-8601 string, like every other timestamp that endpoint reports. A leaked `Date` serialises identically through `JSON.stringify`, so a contract test would still pass. The bug only shows up when something reads the field without going through JSON.
- `src/modules/observability/tests/unit/metrics-overview.support.ts` — Shared helpers for the metrics-overview unit suite. They look up registered metrics by name and run the overview controller. They also capture the payload the controller passes to `successResponse`.
- `src/modules/observability/tests/unit/metrics-overview.test.ts` — Unit tests for `GET /observability/metrics/overview`, checking that the domain rows in the response carry real numbers. The controller looks up each counter by metric name on the shared prom registry and doesn't import `account` directly. A renamed metric or an unregistered module would therefore silently read as zero. The file has one test per wired row that increments the real counter. It also tests the absent-counter path, which is the state a deleted module leaves behind.
- `src/modules/observability/tests/unit/metrics-scraper.test.ts` — Unit tests for `isMetricsScraper`, the credential guard on `GET /observability/metrics`. This guard is the only credential check that bypasses the JWT middleware (Prometheus cannot log in). The tests pin three properties: deny by default, a required `Bearer` scheme, and no throw on length mismatches.
- `src/modules/observability/tests/unit/parked-jobs.test.ts` — Unit tests for `queueHealth`, the queue half of `GET /observability/health`. They check that `queueHealth` passes the result of `parkedCounts()` straight through with no transformation. The behavior of `parkedCounts` itself (channel handling, broker calls) is tested elsewhere, in `tests/unit/infrastructure/adapters/queue.test.ts`. This file covers only the wiring.
- `src/modules/observability/tests/unit/routes.test.ts` — Unit tests for the observability route table. They pin down which endpoints are mounted, in what order, and which guard chain protects each one. They also cover the worker process's separate router, which serves only the metrics scrape.
- `src/modules/observability/tests/unit/stream.test.ts` — Unit tests for the SSE metrics stream in `src/modules/observability/services/stream.ts`. They check behavior that is only visible from outside the module and that fails silently: the SSE wire format, teardown on disconnect, and absorption of errors inside interval callbacks. `getHttpRequestCounters` is mocked and the clock is faked, so frames are deterministic.
- `src/modules/observability/worker-routes.ts` — Defines the Express router served by the worker process for the `observability` module. It exposes only the Prometheus scrape endpoint. Two alert counters (`queue_jobs_dead_lettered_total`, `webhook_delivery_attempts_total`) are updated only in the worker, so without this route nothing would be able to read them.

---
[[target-repo_INDEX|← target-repo index]]
