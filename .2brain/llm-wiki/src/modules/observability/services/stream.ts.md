---
source: src/modules/observability/services/stream.ts
source_sha256: a15bba05ba428524fa8dba8db90a783ead2105da378a48a331107ea0c339c91c
context_sha256: 2d7a7a6f8c280a27bf6e4a697dea9133505b8a86948756e35d4359cc93d89e08
generated_at: 2026-12-19T11:39:17.989206+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/services/stream.ts

## Purpose
Pushes live process and HTTP metrics to dashboards over Server-Sent Events (SSE). SSE was chosen over WebSockets because the data flows one way (server to dashboard), it is plain HTTP with no protocol upgrade or extra dependency, and `EventSource` reconnects automatically.

## Key elements
- `buildObservabilityPayload()` (exported): returns a `Promise<ObservabilityMetricsPayload>`. The payload contains:
  - an ISO timestamp;
  - `uptimeSeconds` and `memory` (in bytes), taken from `processSnapshot()` synchronously before the async counter read;
  - `http.totalRequests` and `http.totalErrors`, cumulative since boot from `getHttpRequestCounters()`;
  - `realtime.sseClients`, the current client count.
- `streamObservabilityMetrics(response, userId, reverify)` (exported): opens the stream through `openSseStream`. If that returns nothing (a cap refused the open and already answered), it returns without registering anything. Otherwise it:
  - adds the response to `sseClients`;
  - sends an immediate `METRICS_SNAPSHOT` frame;
  - sends `METRICS_UPDATED` every 5 s (`UPDATE_INTERVAL_MS`);
  - sends `HEARTBEAT` every 15 s (`HEARTBEAT_INTERVAL_MS`), with a real payload rather than an SSE comment;
  - registers `stream.onClose` to clear both intervals and delete the response from `sseClients`.
- `metricsPusher(response)` (internal): returns a per-stream fire-and-forget function that builds and writes a frame.
  - A failed read skips the frame and logs a `warn` once, until a read succeeds again.
  - A write to an already-dropped socket is swallowed.
- `writeEvent` (internal): writes `event: <channel>\ndata: <json>\n\n`. The trailing blank line ends the frame.
- `sseClients` (internal): a module-level `Set<Response>` of connected clients.

## Relationships
- `src/infrastructure/http/sse.ts` (`openSseStream`): handles the stream setup, the per-account cap and the periodic `reverify` check. It supplies `onClose`.
- `src/modules/observability/http-readback.ts` (`getHttpRequestCounters`) and `src/modules/observability/services/process-snapshot.ts` (`processSnapshot`): the data sources for the payload.
- `src/types/index.ts`: supplies `OBSERVABILITY_CHANNELS`, `ObservabilityMetricsPayload` and `ObservabilityChannel`.
- `src/infrastructure/adapters/logger.ts`: used for the `warn` when a metrics read fails.
- `reverify` is a plain callback supplied by the caller (the route). This module does not know how callers are authenticated.
- `src/modules/observability/tests/unit/stream.test.ts` is its unit test. The file content does not show how `scripts/docs/generate-module-graph.ts`, `src/modules/observability/services/index.ts` or `tests/integration/kernel/outbox.test.ts` relate to it.

## Notes
- `sseClients` is per process. With several copies of the server, each counts only its own clients.
- `realtime.sseClients` is self-referential on purpose. A leak, where connections are added but never removed, shows up as a climbing number on the dashboard those connections feed.
- Counters are cumulative, so clients compute rates by differencing consecutive frames. Memory is left in bytes for the same reason.
- Both intervals must be cleared on close. Otherwise they keep writing to a dead socket, and the leftover `Set` entry pins the `Response` in memory.
- Errors must not escape the interval callbacks, because an unhandled rejection would take the process down.
