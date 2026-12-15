---
source: tests/unit/infrastructure/adapters/managed-connection.test.ts
source_sha256: 03cab0256477167344136291a626093fdd5d0a601cd0f2e5b9a87789e297149d
context_sha256: c892999bda70ee055635f25679ac6412d3df54ed772fed6c106ffef7d34b0e59
generated_at: 2026-12-14T16:16:48.505951+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/managed-connection.test.ts

## Purpose
Unit tests for `manageConnection`, the shared lifecycle used by optional dependencies (e.g. a Redis cache and an AMQP queue). The rules are tested once against a fake handle, with no real Redis or broker, so each dependency doesn't restate (and drift from) its own health-state logic. Four properties are covered: never rejecting, never opening a second connection while one is in flight, warning once per outage, and closing cleanly on shutdown even mid-connect.

## Key elements
- `mockedLogger`: `jest.mocked` view of the mocked `logger` (`info`/`warn`/`error`/`debug` are `jest.fn()`), used to assert warnings.
- `FakeHandle`: `{ id, live }` stand-in for a client or channel. Tests flip `live` to simulate death.
- `deferred<T>()`: helper returning a promise with `resolve`/`reject`, used to hold a connect open mid-flight.
- `setup()`: builds a `manageConnection<FakeHandle>` with observable `connect` (fresh live handle per call, `id` increments), `close`, and `isEnabled` (default `true`) mocks, and `isReady` reading `handle.live`. Returns `{ connection, connect, close, isEnabled }`.
- Test groups:
  - **Switched off**: `state()` is `disabled`, nothing is opened, and it stays `disabled` even after a handle was opened while enabled.
  - **Reported state**: walks `unavailable → connecting → ready → unavailable`. `connecting` means an attempt is in flight.
  - **The handle**: opened once and reused; replaced when no longer ready; re-opened after `forget()` without calling `close`; concurrent `get()` calls share one connect.
  - **Failed connect**: `get()` resolves `undefined` instead of rejecting; the next call retries; one warning per outage; the warning re-arms after a successful connect; `reportUnavailable()` shares the same latch.
  - **Connect returning `undefined`**: state is `unavailable` with no warning.
  - **`stop()`**: closes and forgets the handle (a later `get()` reconnects); waits for an in-flight connect before closing; calls `close(undefined)` when there is no handle; resolves even if `close` rejects.

## Relationships
- Tests `manageConnection` from `src/infrastructure/adapters/managed-connection.ts`. Its options exercised here are `unavailableMessage`, `isEnabled`, `connect`, `isReady` and `close`. Its API is `get()`, `state()`, `forget()`, `reportUnavailable()` and `stop()`.
- Mocks `src/infrastructure/adapters/logger.ts` (replacing its `logger` export) so tests can assert how many warnings the connection logs.

## Notes
- The logger mock is never reset in the file. Warning-count assertions rely on `setup()` creating a fresh connection per test. They also rely on the Jest config clearing mocks between tests (not visible here).
- `disabled` is deliberately not a failure state: a deployment without Redis is supported.
- Comments reference `queue.ts` and the cache adapter as consumers. In `stop()`, `close` is called with `undefined` so an adapter can release resources beyond the handle, such as a TCP connection beneath its channel.
