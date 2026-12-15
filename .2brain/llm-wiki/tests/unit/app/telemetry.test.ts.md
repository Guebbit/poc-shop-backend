---
source: tests/unit/app/telemetry.test.ts
source_sha256: d931ea2bb04f3cdab1c363afa5f1afa8325c0ce8a06bfbda5a95a9926456b142
context_sha256: 159b0de7a2d0e8b3fb206e3119c74f7ebb2e2f6c3b87adb74085608fd9a204e5
generated_at: 2026-12-14T16:09:42.548678+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/telemetry.test.ts

## Purpose
Unit test for `installTelemetry`. It verifies that the in-flight HTTP request gauge is decremented for requests that never finish normally, such as a client abort or a streamed response the client abandons.

## Key elements
- `telemetryMiddleware()` — calls `installTelemetry` with a stub Express app whose `use` is a `jest.fn()`, then returns the first middleware passed to `use`.
- `inflight()` — reads `httpInflightRequests.get()` and returns the first value, or `0` if none exists.
- `describe('installTelemetry')` with one test: a request that emits `close` without `finish` is counted back out of the gauge.

## Relationships
- `src/app/telemetry.ts` — the module under test. Only `installTelemetry` is used, and the test captures the middleware it mounts.
- `src/infrastructure/observability/metrics-http.ts` — provides `httpInflightRequests`, the gauge the test reads before the request, after the middleware runs, and after `close`.
- `tests/support/stub.ts` — provides `asStub` (imported via the `@tests/stub` alias), which casts partial objects to `Express`, `Request` and `Response`.

## Notes
- The test fakes the response with an `EventEmitter` plus `statusCode: 200`, and the request with only `{ method: 'GET' }`. An ESLint disable comment explains the choice: the middleware calls `once`, which `EventTarget` lacks.
- The test records the gauge's `before` value and asserts relative to it (`before + 1`, then `before`). This avoids depending on a zero baseline.
- The test emits only `close` and never `finish`, to simulate a client walking away mid-stream.
