---
source: tests/unit/infrastructure/adapters/managed-connection.test.ts
source_sha256: 03cab0256477167344136291a626093fdd5d0a601cd0f2e5b9a87789e297149d
context_sha256: c892999bda70ee055635f25679ac6412d3df54ed772fed6c106ffef7d34b0e59
generated_at: 2026-12-19T12:44:04.382756+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/managed-connection.test.ts

## Purpose
Unit tests for `manageConnection`, the shared lifecycle wrapper used by optional dependencies (Redis cache, AMQP queue). The rules are tested once against a fake handle, with no real Redis or broker, so each dependency doesn't restate them and drift. The file's header names four load-bearing properties: never rejecting, never opening a second connection while one is in flight, warning once per outage, and closing cleanly even mid-open.

## Key elements
- **`mockedLogger`**: `jest.mocked(logger)`. The logger module is mocked so tests can assert what was logged.
- **`FakeHandle`**: `{ id, live }`. It stands in for a client or channel. Tests flip `live` to simulate death.
- **`deferred<T>()`**: returns a promise plus its `resolve` and `reject`. Tests use it to hold a connect in flight.
- **`setup()`**: builds a `manageConnection<FakeHandle>` with jest-mocked `connect`, `close` and `isEnabled`. `connect` returns a fresh live handle each time by default. Its `isReady` is `handle.live`.
- **Test groups**:
  - *Switched off*: `get()` resolves `undefined`, state is `disabled`, and nothing is opened. It stays `disabled` even after a handle was opened while enabled.
  - *Reported state*: walks `unavailable → connecting → ready → unavailable`. `connecting` means an attempt is in flight.
  - *The handle*: opened once and reused. It is replaced when `isReady` turns false. `forget()` triggers a re-open without calling `close`. Concurrent `get()` calls share one connect.
  - *Failed connect*: resolves `undefined` instead of rejecting. The next call retries. It logs one warning per outage, and the latch re-arms after a successful connect. `reportUnavailable()` shares the same latch.
  - *Connect returning `undefined`*: state is `unavailable` with no warning.
  - *`stop()`*: closes and forgets the handle, so a later `get()` reconnects. It waits for an in-flight connect before closing. It calls `close(undefined)` when no handle is live. It resolves even if `close` rejects.

## Relationships
- Tests `manageConnection` from `src/infrastructure/adapters/managed-connection.ts` through its public surface: `get`, `state`, `forget`, `reportUnavailable` and `stop`. The options used are `unavailableMessage`, `isEnabled`, `connect`, `isReady` and `close`.
- Mocks the `logger` export of `src/infrastructure/adapters/logger.ts` (with `info`, `warn`, `error` and `debug` stubbed) so the warning-once behavior can be asserted.

## Notes
- `disabled` is deliberately not a failure state. A deployment without Redis is supported.
- `close` is called with `undefined` when no handle is live, because an adapter may hold other resources beyond the handle.
- The warning is "latched", not disabled. It re-arms after a successful connect so a later outage is logged again.
- Timing-sensitive cases rely on `connect.mockReturnValue(deferred.promise)` to control when a connect settles.
