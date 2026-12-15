---
source: src/modules/observability/tests/unit/stream.test.ts
source_sha256: 2d14c3e50995fa45f13be538f205a8ad20e0aa5c4ceb6097e11c3f0578ce28b0
context_sha256: 4e501e40f86515e41bde975aca3e79b681e676d2093af10223f13aabecb19fbb
generated_at: 2026-12-15T06:18:31.699935+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/tests/unit/stream.test.ts

## Purpose
Unit tests for the SSE metrics stream in `src/modules/observability/services/stream.ts`. They check behavior that is only visible from outside the module and that fails silently: the SSE wire format, teardown on disconnect, and absorption of errors inside interval callbacks. `getHttpRequestCounters` is mocked and the clock is faked, so frames are deterministic.

## Key elements
- **`getHttpRequestCounters` mock**: a `jest.fn` that resolves `{ totalRequests: 10, totalErrors: 2 }`. It is wired in through `jest.mock('../../http-readback', ...)` and reset in `beforeEach`.
- **`UPDATE_INTERVAL_MS` (5000), `HEARTBEAT_INTERVAL_MS` (15_000), `REVERIFY_INTERVAL_MS` (30_000)**: interval values copied into the test, so a change to the module's intervals gets noticed.
- **`makeResponse()` / `FakeResponse`**: a hand-built Express `Response` stub, created with `asStub`. It records every written frame and the headers set. It exposes `status`, `flushHeaders`, `write` and `end` as mocks, plus `disconnect()`, which fires the registered `close` handlers.
- **`parseFrame()`**: splits a frame into `event`, the JSON `payload` and the trailing `terminator` lines.
- **`reportedClients()`**: reads the open-connection count through `buildObservabilityPayload().realtime.sseClients`.
- **`open()`**: calls `streamObservabilityMetrics(response, 'staff-1', reverify)`. The recheck passes by default. Opened responses are disconnected in `afterEach` so the module-level `Set` starts empty.

Test groups visible in the file:
- **`buildObservabilityPayload`**:
  - The payload carries memory, http counters and the SSE client count.
  - It validates against `ObservabilityMetricsPayloadSchema`.
  - The timestamp is ISO-8601.
  - Uptime is floored, not rounded.
- **The open-connection count**: it goes up per stream and is released on disconnect.
- **Opening a stream**:
  - It answers 200 with the SSE headers: `Content-Type: text/event-stream`, `Cache-Control: no-store, no-transform`, `Connection: keep-alive` and `X-Accel-Buffering: no`.
  - Headers are flushed at once.
  - An immediate `observability.metrics.snapshot` frame is sent.
  - Frames end in `\n\n`.
  - Each payload stays on a single `data:` line.
- **The two timers**:
  - `observability.metrics.updated` fires every 5s and not before.
  - `observability.heartbeat` fires on its own 15s timer.
- **The permission recheck**: it starts with a test that no recheck happens before 30s. The file is truncated after that point.

## Relationships
- **`src/modules/observability/services/stream.ts`**: the module under test. It supplies `buildObservabilityPayload` and `streamObservabilityMetrics`.
- **`@types` (`src/types/index.ts`)**: supplies `ObservabilityMetricsPayloadSchema`, the strict AsyncAPI-generated schema that payloads are validated against.
- **`@infrastructure/adapters/logger` (`src/infrastructure/adapters/logger.ts`)**: imported as `logger`. In the visible portion it is not yet used. It is presumably there for the "rejected read is logged" assertions.
- **`@tests/stub` (`tests/support/stub.ts`)**: supplies `asStub`, which casts the partial fake to `Response`.
- **`../../http-readback`**: mocked, so no real counters are read.

## Notes
- Fake timers are used throughout. Tests advance them with `jest.advanceTimersByTimeAsync` so pending promises settle.
- The interval constants are deliberately duplicated rather than imported.
- The uptime-floor test refers to `src/modules/observability/services/process-snapshot.ts` and the health endpoint. Both should report the same uptime for a dashboard that shows them side by side.
- `open()` registers every stream in `opened`. A test that leaves a stream open without it would leak into the connection-count assertions.
