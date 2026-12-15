---
source: src/infrastructure/http/sse.ts
source_sha256: 5c5eb5847a579939ca200feb2183c2b1852ed7d04f66a7e709194f96655051a5
context_sha256: eb9843b973a10229d3b6adef94ccb24a93191565a889bdc4c3db1af8fa5f2ec0
generated_at: 2026-12-14T11:06:02.145742+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/sse.ts

## Purpose
Shared plumbing for every Server-Sent Events stream: response headers, per-process and per-user connection caps, a periodic fail-closed permission recheck, and teardown. What each stream writes (frames, heartbeat) and its own connection registry stay with the owning module.

## Key elements
- `openSseStream(response, userId, reverify)`: admits the stream against the caps, sets SSE headers, flushes them, and starts a 30 s recheck timer. Returns an `SseStream` handle, or `undefined` if a cap refused the open (the 429/503 has already been sent, so the caller must return without registering anything).
- `SseStream`: the handle returned to the owner.
  - `onClose(cleanup)` registers cleanup that runs once when the stream ends (client gone or access revoked).
  - `end()` ends the stream server-side with a jittered `retry:` field, for an owner whose frame source is gone.
- `endSseStreams()`: ends every open stream in the process, each with a jittered `retry:`. Intended to be called once the shutdown delay is over, because `server.close()` waits on open streams.
- `admit` / `release` (internal): maintain `openTotal` and the `openPerUser` map. A full process gets a 503 via `rejectServiceUnavailable`. A user at their share gets a 429 with `Retry-After` of 30 s.
- Limits come from `sseConfig()`: `NODE_SSE_MAX_STREAMS` and `NODE_SSE_MAX_STREAMS_PER_USER`.
- Headers set: `Content-Type: text/event-stream`, `Cache-Control: no-store, no-transform`, `X-Accel-Buffering: no`, and `Connection: keep-alive` unless the server is draining.
- Constants: `REVERIFY_INTERVAL_MS` (30 s), `DRAIN_RETRY_MIN_MS` (1000) and `DRAIN_RETRY_MAX_MS` (5000, exclusive). The drain retry delay is `randomInt` between the two, so the streams of one stopped copy don't all reconnect in the same second.

## Relationships
- `src/infrastructure/http/config.ts`: supplies `sseConfig()` for the caps.
- `src/infrastructure/http/errors.ts`: `rejectServiceUnavailable` sends the 503 when the process is full.
- `src/infrastructure/http/response.ts`: `generateRateLimited` and `rejectResponse` build and send the per-user 429.
- `src/infrastructure/runtime/readiness.ts`: `isServerDraining()` decides whether to offer keep-alive.
- `src/infrastructure/runtime/server-lifecycle.ts`: the shutdown path that drains streams via `endSseStreams` (per the doc comment; the call site isn't in this file).
- `src/modules/notifications/services/stream.ts` and `src/modules/observability/services/stream.ts`: the stream owners that call `openSseStream` (inferred from the module doc: they own frames and registries).
- `docs/understand/defences/real-time.md` and `docs/understand/defences/denial-of-service.md`: the design rationale. The module doc links to `real-time.md#opening-the-stream`.
- Tests: `tests/unit/infrastructure/http/sse.test.ts` (and `tests/unit/infrastructure/runtime/server-lifecycle.test.ts` for the drain interaction).

## Notes
- Fail closed: `reverify` returning `false` or rejecting ends the stream. The file takes `reverify` as a plain callback so it stays agnostic of how a caller is authenticated.
- Teardown is idempotent. A revoked stream ends itself, and the later `close` event would otherwise release the slot twice.
- The `close` event handles any disconnect (tab closed, navigation, network drop, proxy timeout).
- Cap state (`openTotal`, `openPerUser`, `drainers`) is module-level and per-process, not shared across server copies.
- `no-transform` stops proxy rewriting (e.g. gzip) but not buffering. `X-Accel-Buffering: no` is what stops nginx buffering.
- `endSseStreams` deletes from the `drainers` set while iterating it, which is safe for a `Set`.
