---
source: tests/unit/app/process-boot.test.ts
source_sha256: 59555c1a3bf446c5834707549bdf33c9999c06dd088b2da1e9ec7146275f69fb
context_sha256: 822b156fbac764b66069a52c3329ff8e6fd28f0ca98c9ed45a24e78c681a9ec4
generated_at: 2026-12-14T16:09:07.785855+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/process-boot.test.ts

## Purpose
Unit tests for `bootProcess` and `createStop` from `src/app/process-boot.ts`, the startup and shutdown logic shared by the web and worker processes. The tests pin the boot order (stores connect, then rendering, then validation messages that depend on loaded translations) and the shutdown semantics (single in-flight teardown, listener cleanup, per-module settle hooks).

## Key elements
- `calls` / `step(name)`: a shared array and a factory that records each boot step's name when it runs, so the tests can assert order.
- `shutdownInfra`: a `jest.fn` standing in for the server-lifecycle teardown. It records the server and the two settle callbacks it receives.
- `jest.mock(...)` block: replaces database, cache, queue, validation messages, rendering, workers, i18n, jobs, modules, server-lifecycle, settle and outbox with recording stubs. The mocked `appJobs` has `sweep:app` with `staleAfter: 1800`. The mocked `enabledModules` has one module whose job `sweep:module` has `staleAfter: 'none'`.
- `describe('bootProcess')`:
  - Asserts the exact order `database, cache, queue, writeback, rendering, locale-refresh, validation-messages`.
  - Asserts that `job_stale_after_seconds` is exported for every app and module job, with `+Inf` for the `'none'` opt-out.
- `describe('createStop')`:
  - Passes the server returned by the getter to `shutdownInfra`.
  - Calls the `forget` callback once the teardown settles.
  - Concurrent `stop()` calls share one shutdown (`shutdownInfra` called once).
  - A later `stop()` after settling runs a fresh shutdown (called twice).
  - Each module's `settle` is invoked with the same timeout passed to the third argument of `shutdownInfra`. A module without `settle` is skipped.

## Relationships
- `src/app/process-boot.ts`: the unit under test. Its `bootProcess` and `createStop` are imported after the mocks are installed.
- `src/infrastructure/observability/metrics-registry.ts`: the real `metricsRegistry` is not mocked. The test reads `job_stale_after_seconds` from it via `getSingleMetricAsString`.
- `src/kernel/registry.ts`: supplies the `AppModule` type for the module stubs passed to `createStop`.
- `tests/support/stub.ts`: `asStub` builds partial `Server` and `AppModule` objects.
- `src/infrastructure/persistence/revision-plugin.ts`: no direct use is visible in this file.

## Notes
- Mocks must be declared before the imports of `@infrastructure/observability/metrics-registry` and `@app/process-boot`. The `jest.mock` factories reference `calls`, `step` and `shutdownInfra`, which is why those are defined above them.
- `beforeEach` clears `calls` and all mocks. The metrics registry is real and is not reset between tests.
- Boot step order is the tested behaviour, so adding or reordering steps in `bootProcess` requires updating the expected array.
