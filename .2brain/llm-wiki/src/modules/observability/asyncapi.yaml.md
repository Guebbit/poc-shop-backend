---
source: src/modules/observability/asyncapi.yaml
source_sha256: 326ce6f95bac223903d3522058a175a0cf8e39622a06c8cbe91da3ad72199fa7
context_sha256: 37fdd68a0e44d99ca30efeceddcd85d48298bd0e8bfb135329dd62780512e961
generated_at: 2026-12-19T11:38:16.749334+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/asyncapi.yaml

## Purpose
The observability module's AsyncAPI 3.0.0 document, describing the Server-Sent Events (SSE) stream served at `/observability/events`. It is a complete, standalone document, so it can be linted (`npm run lint:asyncapi:modules`) and read on its own. It is also a "slice": the bundler merges its server, channels, operations and components into the root contracts. The module owns these because it owns the route.

## Key elements
- **`info`**: Exists only to make the file valid standalone. The real `info` and tags come from `shared/contracts/asyncapi.root.yaml`.
- **`servers.sseLocal`**: `localhost:3000`, protocol `http`. It is declared here rather than in the root, so a bundle that omits this module also omits the server.
- **Channels**, all marked `x-transport: sse`:
  - `observability.metrics.snapshot`: sent once on connect.
  - `observability.metrics.updated`: periodic update, pushed every 5 seconds.
  - `observability.heartbeat`: 15-second keep-alive that carries no metrics.
- **Operations** (all `action: send`): `sseMetricsSnapshot`, `sseMetricsUpdated`, `sseHeartbeat`. Each is bound to its channel and message.
- **Messages**: `MetricsSnapshotEvent`, `MetricsUpdatedEvent` and `HeartbeatEvent`. All three use the same payload schema.
- **`ObservabilityMetricsPayload`**: A closed object (`additionalProperties: false`) with these required fields:
  - `timestamp` (date-time)
  - `uptimeSeconds` (integer, minimum 0)
  - `memory` (`MemoryUsage`): `rss`, `heapUsed`, `heapTotal`, `external`
  - `http` (`HttpMetrics`): `totalRequests`, `totalErrors`
  - `realtime` (`RealtimeMetrics`): `sseClients`

  All numeric fields are non-negative integers.

## Relationships
- **`src/modules/observability/openapi.yaml`**: The REST counterpart in the same module. Both are complete standalone documents. The operation descriptions here say memory values are in bytes, matching what `GET /observability/health` publishes.
- **`src/modules/notifications/asyncapi.yaml`**: A sibling module slice. The header comment says the bundler merges slices into the root contracts, but this file doesn't show how the two interact.

## Notes
- The service-wide `info` and tags come from `shared/contracts/asyncapi.root.yaml`. The payload shape is `buildObservabilityPayload` in `stream.ts`, and `npm run gen:asyncapi` generates the types that function is checked against.
- `scripts/contracts/generate-asyncapi-types.ts` selects SSE channels by `x-transport: sse`, not by the `observability.` name prefix. A new SSE channel here needs the marker.
- The nested objects have explicit `title`s (`MemoryUsage`, `HttpMetrics`, `RealtimeMetrics`). Without a title, Modelina invents `AnonymousSchemaN` names that are renumbered whenever an unrelated schema is added.
- The heartbeat message reuses `ObservabilityMetricsPayload`, even though its description says it carries no metrics.
- The snapshot and periodic update share one payload shape, so a client handles a single message type.
- Memory values are in bytes.
