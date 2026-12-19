---
source: tests/unit/app/worker.test.ts
generated_at: 2026-12-19T12:42:29.797114+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/worker.test.ts

## Purpose
Unit test for `src/worker.ts`, the worker process entry. It checks that the entry loads its environment first, starts OTel tracing next, and only then loads and starts the worker. The worker pulls in the models and the handlers' own dependencies, which OTel must patch, so the order matters. This is the same reason `main.test.ts` gives for the main entry.

## Key elements
- `loaded`: an array that records the order in which the mocked collaborators are touched.
- `stop` and `start`: mocks for the built worker's teardown and start. `start` resolves with `{}` by default.
- `registerSignalHandlers` and `failBoot`: mocks for the lifecycle's signal wiring and boot-failure exit. They are recorded rather than run.
- `jest.mock(...)` calls: replace these modules:
  - `otel-sdk`: `startTracing` pushes `'tracing'`.
  - `mongoose-boot`: pushes `'mongoose-boot'` when it loads.
  - `config/dotenv`: pushes `'dotenv'` when it loads.
  - `development-doubles`: `loadDevelopmentDoubles` pushes `'development-doubles'`.
  - `@app/worker-process`: pushes `'worker-process'` when it loads, and `createWorker` returns `{ start, stop }`.
  - `server-lifecycle`: supplies `registerSignalHandlers` and `failBoot`.
- `settle()`: waits one `setImmediate` tick so the entry's dynamic imports can finish.
- `beforeEach`: calls `jest.resetModules()`, because the entry runs on import. It also clears `loaded` and the mocks.
- Test cases:
  - Success path: `loaded` must equal `dotenv`, `mongoose-boot`, `tracing`, `development-doubles`, `worker-process`, in that order. `registerSignalHandlers` must be called with `stop`, `start` must be called once, and `failBoot` must not be called.
  - Failure path: when `start` rejects, `failBoot` must be called with the error and `stop`.

## Relationships
- It has no graph neighbors. It dynamically imports `src/worker.ts` (the unit under test) and replaces that entry's collaborators with mocks: `@infrastructure/runtime/otel-sdk`, `@infrastructure/runtime/mongoose-boot`, `@infrastructure/runtime/server-lifecycle`, `src/infrastructure/config/dotenv`, `src/app/development-doubles` and `@app/worker-process`.

## Notes
- The tracing entry in the expected order is pushed when `startTracing()` is called. The other entries are pushed when their module is first loaded, or, for `development-doubles`, when its loader function is called.
- The assertions need a fresh module registry for each test, because the entry's work happens as an import side effect.
