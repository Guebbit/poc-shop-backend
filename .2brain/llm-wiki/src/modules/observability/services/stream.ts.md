---
source: src/modules/observability/services/stream.ts
source_sha256: a15bba05ba428524fa8dba8db90a783ead2105da378a48a331107ea0c339c91c
context_sha256: 2d7a7a6f8c280a27bf6e4a697dea9133505b8a86948756e35d4359cc93d89e08
<<<<<<< HEAD
generated_at: 2026-12-14T13:15:23.646685+00:00
=======
generated_at: 2026-12-19T06:23:11.024017+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/services/stream.ts

## Purpose
<<<<<<< HEAD
Pushes live process and HTTP metrics to dashboards over Server-Sent Events (SSE). SSE was chosen over WebSockets because the data flows one way, it is plain HTTP with no upgrade or extra dependency, and `EventSource` reconnects automatically.

## Key elements
- `buildObservabilityPayload()` is exported. It returns a `Promise<ObservabilityMetricsPayload>` with these fields:
  - `timestamp` as an ISO-8601 string.
  - `uptimeSeconds`.
  - `memory` in bytes, taken from `processSnapshot()`.
  - `http.totalRequests` and `http.totalErrors`, which are cumulative since boot.
  - `realtime.sseClients`, the current number of connected streams.
- `streamObservabilityMetrics(response, userId, reverify)` is exported. It opens the stream through `openSseStream` and returns early if a cap refused the open. Otherwise it:
  - registers the response in `sseClients`;
  - sends an immediate `METRICS_SNAPSHOT` frame;
  - sends `METRICS_UPDATED` every 5s;
  - sends `HEARTBEAT` every 15s;
  - on close, clears both intervals and deletes the response from `sseClients`.
- `sseClients` is a module-level `Set<Response>` with one entry per connected client.
- `metricsPusher(response)` returns a per-stream function that builds a payload and writes it as a frame. A failed read skips the frame and logs one `warn` until a read succeeds again. Write errors on dropped sockets are swallowed.
- `writeEvent` writes the `event: …\ndata: <JSON>\n\n` frame.
- `UPDATE_INTERVAL_MS` is 5000 and `HEARTBEAT_INTERVAL_MS` is 15000.

## Relationships
- `src/infrastructure/http/sse.ts` (`openSseStream`) sets up the SSE response, enforces the per-account stream cap, polls `reverify`, and provides `onClose`.
- `src/modules/observability/services/process-snapshot.ts` supplies uptime and memory values. `src/modules/observability/http-readback.ts` supplies `getHttpRequestCounters`.
- `src/types/index.ts` supplies `OBSERVABILITY_CHANNELS`, `ObservabilityChannel` and `ObservabilityMetricsPayload`.
- `src/infrastructure/adapters/logger.ts` receives the skipped-frame warning.
- The caller supplies `reverify` as a plain callback, so this module never calls auth directly.
- `src/modules/observability/tests/unit/stream.test.ts` covers this module. `scripts/docs/generate-module-graph.ts`, `src/modules/observability/services/index.ts` and `tests/integration/kernel/outbox.test.ts` also appear in the dependency graph.

## Notes
- `sseClients` is per-process. With several instances, each counts only its own clients.
- `realtime.sseClients` is self-referential. A leak in the set would show up as a climbing number on the dashboard it feeds.
- Frames must end in `\n\n`, or the client buffers indefinitely. Payloads must be single-line, which JSON guarantees.
- The metrics push is fire-and-forget (`void` plus a trailing `.catch`). An unhandled rejection in an interval callback would crash the process.
- The heartbeat is a real payload frame rather than an SSE comment, so clients can use it as a liveness signal. The 15s interval stays under the usual 30–60s proxy idle timeouts.
- Clients derive rates by differencing consecutive frames. This is why memory is sent in raw bytes and counters are cumulative.
- Cleanup in `onClose` is required. Without it the intervals would keep writing to a dead socket, and the `Set` entry would pin the `Response` in memory.
=======
Streams live process/runtime metrics to dashboards over Server-Sent Events (SSE). SSE was chosen over WebSockets because the data flows one way (server to dashboard), it is plain HTTP with no upgrade or extra dependency, and `EventSource` reconnects automatically.

## Key elements
- `buildObservabilityPayload()` is exported. It returns a `Promise<ObservabilityMetricsPayload>` with these fields:
  - an ISO timestamp
  - `uptimeSeconds`
  - `memory`, in bytes, from `processSnapshot()`
  - `http.totalRequests` and `http.totalErrors`, which are cumulative since boot
  - `realtime.sseClients`, the current client count
- `streamObservabilityMetrics(response, userId, reverify)` is exported. It opens the stream through `openSseStream`. If a cap refused the open, it returns without registering anything. Otherwise it:
  - adds the response to `sseClients`
  - immediately pushes a `METRICS_SNAPSHOT` frame
  - pushes `METRICS_UPDATED` every 5 s
  - pushes `HEARTBEAT` every 15 s
  - clears both intervals and removes the client in `stream.onClose`
- `sseClients` is a module-level `Set<Response>` with one entry per connected client. It is per-process.
- `metricsPusher(response)` returns a fire-and-forget function that pushes one frame per call.
  - A failed metrics read skips the frame. It logs a `warn` once per stream until a read succeeds again.
  - A write to an already-dropped socket is swallowed, so nothing becomes an unhandled rejection inside the timer.
- `writeEvent` writes the SSE frame `event: <channel>\ndata: <JSON>\n\n`.

## Relationships
- `src/infrastructure/http/sse.ts` (`openSseStream`) sets up the stream, applies the per-account caps, polls `reverify`, and provides `onClose`.
- `src/infrastructure/adapters/logger.ts` receives the `warn` when a metrics read fails.
- `src/modules/observability/services/process-snapshot.ts` (`processSnapshot`) supplies uptime and memory.
- `src/modules/observability/http-readback.ts` (`getHttpRequestCounters`) supplies the HTTP counters.
- `src/types/index.ts` supplies `OBSERVABILITY_CHANNELS` and the payload and channel types.
- `src/modules/observability/tests/unit/stream.test.ts` is the unit test for this file.
- `scripts/docs/generate-module-graph.ts`, `src/modules/observability/services/index.ts` and `tests/integration/kernel/outbox.test.ts` appear as graph neighbors. This file contains no direct interaction with them.

## Notes
- Clients derive rates by differencing consecutive frames, so the counters and memory values are deliberately cumulative and unrounded.
- `realtime.sseClients` is self-referential. A leak of connections would show up as a climbing number on the dashboard those connections feed.
- Cleanup matters. Uncleared intervals would keep writing to a dead socket, and a stale `Set` entry would pin the `Response` in memory.
- `reverify` is a plain callback so this module stays agnostic of how callers are authenticated.
- The heartbeat is a real payload frame, not an SSE comment. This lets clients use it as a liveness signal, and it keeps proxies from closing idle streams.
>>>>>>> core
