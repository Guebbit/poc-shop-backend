---
source: src/modules/observability/tests/unit/stream.test.ts
generated_at: 2026-12-14T13:16:52.363343+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/tests/unit/stream.test.ts

## Purpose
Unit tests for the SSE metrics stream in `src/modules/observability/services/stream.ts`. They check behavior that is only visible from outside the module and fails silently: the SSE wire format, teardown on disconnect (timers cleared, connection `Set` entry removed), and absorption of errors inside interval callbacks. `getHttpRequestCounters` is mocked and Jest fake timers are used, so frames are deterministic.

## Key elements
- `getHttpRequestCounters`: a `jest.fn` returning `{ totalRequests: 10, totalErrors: 2 }`. It is wired in through `jest.mock('../../http-readback', ...)` and reset in `beforeEach`.
- `UPDATE_INTERVAL_MS` (5000), `HEARTBEAT_INTERVAL_MS` (15 000) and `REVERIFY_INTERVAL_MS` (30 000): the intervals, copied into the test so a change to them is noticed.
- `FakeResponse` / `makeResponse()`: a hand-built Express `Response` stub made with `asStub`.
  - It records every `write` in `frames` and every `setHeader` in `headers`.
  - It exposes mocks for `status`, `flushHeaders`, `write` and `end`.
  - `disconnect()` fires the registered `close` handlers.
- `parseFrame()`: splits a frame into `event`, the JSON `payload` and the trailing `terminator` parts.
- `reportedClients()`: reads the open-connection count through `buildObservabilityPayload().realtime.sseClients`.
- `open()`: a helper inside the top-level `describe`. It starts `streamObservabilityMetrics(response, 'staff-1', reverify)`, with a recheck that passes by default, and tracks the response. `afterEach` disconnects every tracked response, so the module-level `Set` starts empty for the next test.

Suites visible in the file:
- **`buildObservabilityPayload`**
  - Reports memory, HTTP counters and `sseClients`.
  - Validates against `ObservabilityMetricsPayloadSchema`.
  - Uses an ISO-8601 timestamp.
  - Floors `uptimeSeconds`, e.g. 12.7 becomes 12.
- **The open-connection count**: the count goes up per stream and is released on disconnect.
- **Opening a stream**
  - Responds 200 with the SSE headers (`text/event-stream`, `no-store, no-transform`, `keep-alive`, `X-Accel-Buffering: no`).
  - Flushes headers immediately.
  - Sends an immediate `observability.metrics.snapshot` frame.
  - Ends frames with `\n\n`.
  - Keeps the data on a single line.
- **The two timers**
  - Sends `observability.metrics.updated` every 5s.
  - Sends nothing early.
  - Sends `observability.heartbeat` on a separate 15s timer. In 15s that gives 1 heartbeat and 3 updates.
- **The permission recheck**: the visible part only checks that `reverify` is not called before 30s. The rest of the file is not shown.

## Relationships
- `src/modules/observability/services/stream.ts`: the module under test. Its `buildObservabilityPayload` and `streamObservabilityMetrics` exports are imported.
- `src/types/index.ts`: supplies `ObservabilityMetricsPayloadSchema` (imported from `@types`), which validates built payloads against the AsyncAPI contract.
- `tests/support/stub.ts`: supplies `asStub` (imported from `@tests/stub`), which casts the partial fake to `Response`.
- `src/infrastructure/adapters/logger.ts`: `logger` is imported. In the visible portion it is not used. Its role is probably checking the logged errors described in the header comment, but that is not shown.

## Notes
- The `getHttpRequestCounters` mock path is `../../http-readback`, resolved from the test file. The `jest.mock` call comes before the import of the service module.
- Tests advance time with `jest.advanceTimersByTimeAsync`. The immediate snapshot is asynchronous, so it needs `advanceTimersByTimeAsync(0)` before it appears in `frames`.
- The uptime-flooring test exists to keep this payload consistent with `GET /observability/health`, which uses the shared reader in `modules/observability/services/process-snapshot.ts`.
