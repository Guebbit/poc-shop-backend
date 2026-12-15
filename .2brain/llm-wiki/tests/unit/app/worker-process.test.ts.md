---
source: tests/unit/app/worker-process.test.ts
source_sha256: 53d79f1dc91dc2df57bf7a0558f03327e15638bec41dbab733763f21984b0867
context_sha256: 36f121d03e3acdbce3765432d512f5c87b684d45e5f15af5a702505ef69fdd17
generated_at: 2026-12-14T16:09:58.736019+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/worker-process.test.ts

## Purpose
Unit tests for `createWorker` from `@app/worker-process`. They pin down what the worker process boots, in what order, how its own HTTP listener answers on `NODE_WORKER_PORT`, and what it hands to the shared teardown. The key invariant is that queue consumers bind last, after the shared boot (stores, translations, mail templates).

## Key elements
- **`calls`**: an array recording the order of steps the mocked boot and consumer registration ran (`'boot-process'`, `'consumers'`).
- **Mocks**:
  - `../../../src/app/process-boot`: `bootProcess` pushes to `calls`; `createStop` delegates to a `jest.fn` that returns the recorded `stopProcess`.
  - `../../../src/app/workers`: `registerWorkers` pushes `'consumers'`.
  - `@kernel/registry`: `registerModules` is a `jest.fn`.
  - `../../../src/app/config`: exposes `APP_CONFIG_SLICES: ['stub-slice']`.
  - `../../../src/modules`: `enabledModules` is a stub list. The `observability` entry mounts the real `workerRouter` from `@modules/observability/worker-routes` at `/observability`. The other entry, `no-worker-routes`, has no worker mounts.
- **`urlOf(server, path)`**: builds a `127.0.0.1` URL from the started server's port.
- **`freePort()`**: asks the OS for a free port by listening on 0 and then closing the probe.
- **`withStartedWorker(body)`**: sets `NODE_WORKER_PORT` through `setEnvironment`, calls `createWorker().start()`, runs `body(server)`, then closes the server.
- **Test cases**:
  - Creation calls `registerModules` once with the config slices.
  - `createStop` receives `enabledModules`, so module `settle` hooks run at shutdown.
  - `boot()` runs `boot-process` and then `consumers`.
  - The listener is open only after the consumers are bound.
  - `GET /livez` returns 200, while an API route such as `/products` returns 404.
  - Unknown paths return a problem-details 404 (`application/problem+json`) with secure headers: no `x-powered-by`, and `x-content-type-options: nosniff`.
  - `/observability/metrics` returns 401 for no or wrong bearer token and 200 with the correct `NODE_METRICS_TOKEN`, with a body containing `# HELP`.
  - `/observability/metrics` returns 503 when no token is configured.

## Relationships
- **`src/app/worker-process.ts`**: the unit under test. Its `createWorker` is imported through the `@app/worker-process` alias.
- **`src/modules.ts`**: mocked so `enabledModules` contains only the observability worker mount and a module without worker routes. A test also asserts that this same array is passed to `createStop`.
- **`tests/support/environment.ts`**: provides `setEnvironment` (imported as `@tests/environment`), used to set `NODE_WORKER_PORT` and `NODE_METRICS_TOKEN`.

## Notes
- The `jest.mock` calls are declared before the `createWorker` and `enabledModules` imports, so the module under test loads against the stubs.
- Only the observability router is real. Boot, workers, the registry and the config are stubs.
- The tests make real HTTP requests with `fetch` against an actual listener, and each one closes the server when its body settles.
- `beforeEach` resets `calls` and clears all mocks.
