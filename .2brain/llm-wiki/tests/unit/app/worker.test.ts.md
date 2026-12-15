---
source: tests/unit/app/worker.test.ts
source_sha256: 2dba84ef6558384aa7482fcb7176158c1ee3ad586328217a6fdffcf45ce4fd80
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:10:05.289729+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/worker.test.ts

## Purpose
Unit test for `src/worker.ts`, the worker process entry. It checks that the entry loads the environment first, starts tracing next, and builds the worker last. The ordering matters because the worker pulls in models and handler dependencies that OTel must patch, so it has to load after `startTracing()`. The reasoning matches `main.test.ts`. The file also checks what the entry does with the worker it built.

## Key elements
- `loaded`: array that records the order in which the mocked collaborators are touched.
- `stop` / `start`: `jest.fn` stand-ins for the built worker's teardown and start. `start` resolves `{}` by default.
- `registerSignalHandlers` / `failBoot`: mocks of the lifecycle's signal wiring and boot-failure exit. They record calls instead of installing handlers or exiting.
- `jest.mock(...)` calls: replace these modules, and each pushes a label onto `loaded` (`tracing` pushes when `startTracing()` is called):
  - `@infrastructure/runtime/otel-sdk` (`startTracing`)
  - `@infrastructure/runtime/mongoose-boot`
  - `src/infrastructure/config/dotenv`
  - `src/app/development-doubles` (`loadDevelopmentDoubles`)
  - `@app/worker-process` (`createWorker` returns `{ start, stop }`)
  - `@infrastructure/runtime/server-lifecycle` (`registerSignalHandlers`, `failBoot`)
- `settle()`: waits one `setImmediate` tick so the entry's dynamic imports can finish.
- Test 1: imports `src/worker` and expects `loaded` to equal `dotenv`, `mongoose-boot`, `tracing`, `development-doubles`, `worker-process`. It also expects `registerSignalHandlers` to be called with `stop`, `start` to be called once, and `failBoot` not to be called.
- Test 2: makes `start` reject once with `Error('broker auth refused')`. It calls `jest.resetModules()`, re-imports the entry, and expects `failBoot` to be called with that error and `stop`.

## Relationships
The test has no dependency-graph neighbors. It imports only `src/worker` and replaces that entry's collaborators with mocks, listed under Key elements.

## Notes
- The entry runs on import, so the second test calls `jest.resetModules()` to run it again.
- `loaded` and the mock call counts are never reset between tests. The first test's order assertion works only because it runs first. The second test checks only `failBoot`, which the first test left uncalled.
