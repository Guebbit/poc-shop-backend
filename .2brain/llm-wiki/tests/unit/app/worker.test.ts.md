---
source: tests/unit/app/worker.test.ts
<<<<<<< HEAD
source_sha256: 2dba84ef6558384aa7482fcb7176158c1ee3ad586328217a6fdffcf45ce4fd80
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:10:05.289729+00:00
=======
source_sha256: 976b4d50f7e3b7f37a722d9de99362a37515b4a5b50ba32ac3de178fe5daceae
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T06:33:46.515202+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/worker.test.ts

## Purpose
<<<<<<< HEAD
Unit test for `src/worker.ts`, the worker process entry. It checks that the entry loads the environment first, starts tracing next, and builds the worker last. The ordering matters because the worker pulls in models and handler dependencies that OTel must patch, so it has to load after `startTracing()`. The reasoning matches `main.test.ts`. The file also checks what the entry does with the worker it built.

## Key elements
- `loaded`: array that records the order in which the mocked collaborators are touched.
- `stop` / `start`: `jest.fn` stand-ins for the built worker's teardown and start. `start` resolves `{}` by default.
- `registerSignalHandlers` / `failBoot`: mocks of the lifecycle's signal wiring and boot-failure exit. They record calls instead of installing handlers or exiting.
- `jest.mock(...)` calls: replace these modules, and each pushes a label onto `loaded` (`tracing` pushes when `startTracing()` is called):
  - `@infrastructure/runtime/otel-sdk` (`startTracing`)
=======
Unit test for `src/worker.ts`, the worker process entry. It verifies the startup order (environment, then tracing, then the worker) and how the entry handles the worker it builds. The worker is loaded after `startTracing()` because the worker pulls in the models and the handlers' dependencies, which OTel must patch. The same reasoning applies to `main.test.ts`.

## Key elements
- `loaded`: an array that records which collaborators were touched, in order. The mock factories and `startTracing` push to it.
- `stop` and `start`: `jest.fn` stand-ins for the built worker's teardown and start. Both resolve by default.
- `registerSignalHandlers` and `failBoot`: mocks of the lifecycle's signal wiring and boot-failure exit. They record calls and do not install handlers or exit.
- `jest.mock(...)` calls replacing these modules:
  - `@infrastructure/runtime/otel-sdk` (pushes `'tracing'` from `startTracing`)
>>>>>>> core
  - `@infrastructure/runtime/mongoose-boot`
  - `src/infrastructure/config/dotenv`
  - `src/app/development-doubles` (`loadDevelopmentDoubles`)
  - `@app/worker-process` (`createWorker` returns `{ start, stop }`)
<<<<<<< HEAD
  - `@infrastructure/runtime/server-lifecycle` (`registerSignalHandlers`, `failBoot`)
- `settle()`: waits one `setImmediate` tick so the entry's dynamic imports can finish.
- Test 1: imports `src/worker` and expects `loaded` to equal `dotenv`, `mongoose-boot`, `tracing`, `development-doubles`, `worker-process`. It also expects `registerSignalHandlers` to be called with `stop`, `start` to be called once, and `failBoot` not to be called.
- Test 2: makes `start` reject once with `Error('broker auth refused')`. It calls `jest.resetModules()`, re-imports the entry, and expects `failBoot` to be called with that error and `stop`.

## Relationships
The test has no dependency-graph neighbors. It imports only `src/worker` and replaces that entry's collaborators with mocks, listed under Key elements.

## Notes
- The entry runs on import, so the second test calls `jest.resetModules()` to run it again.
- `loaded` and the mock call counts are never reset between tests. The first test's order assertion works only because it runs first. The second test checks only `failBoot`, which the first test left uncalled.
=======
  - `@infrastructure/runtime/server-lifecycle`
- `settle()`: waits one `setImmediate` tick so the entry's dynamic imports can finish.
- Test cases:
  - **Success path:** `loaded` must equal `dotenv`, `mongoose-boot`, `tracing`, `development-doubles`, `worker-process`, in that order. `registerSignalHandlers` is called with `stop`, `start` is called once, and `failBoot` is not called.
  - **Failure path:** when `start` rejects, `failBoot` is called with the error and `stop`.

## Relationships
It imports `src/worker` and mocks that module's collaborators. No graph neighbors are listed.

## Notes
- The entry runs on import. `beforeEach` calls `jest.resetModules()`, clears `loaded`, and clears the `registerSignalHandlers`, `start` and `failBoot` mocks (not `stop`), so every case gets a fresh module load.
- The factories for `mongoose-boot`, `dotenv` and `worker-process` push to `loaded` when they run. Their position in the order therefore shows when the entry first imports them.
- The failure test uses `start.mockRejectedValueOnce`.
>>>>>>> core
