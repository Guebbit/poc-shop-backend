---
source: src/infrastructure/http/sse.ts
source_sha256: 5c5eb5847a579939ca200feb2183c2b1852ed7d04f66a7e709194f96655051a5
context_sha256: a37cc9d9f88d33103aac66c06acdc909f975bd880eca84bea0cc6cf8b25e8c94
generated_at: 2026-12-19T11:02:25.250509+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/sse.ts

## Purpose
Holds the parts of a Server-Sent Events stream that every stream shares: response headers, per-process and per-user connection caps, a periodic permission recheck that fails closed, and teardown. What each stream writes (frames, heartbeat) and its own connection registry stay in the module that owns the stream.

## Key elements
- **`openSseStream(response, userId, reverify)`**: Admits the stream against the caps, then sets status 200 and the SSE headers and flushes them. It starts a 30 s `reverify` interval and returns an `SseStream` handle. It returns `undefined` if a cap refused the open. The 429 or 503 has already been sent in that case, so the caller must not register anything.
  - Headers set: `Content-Type: text/event-stream`, `Cache-Control: no-store, no-transform`, and `X-Accel-Buffering: no`.
  - `Connection: keep-alive` is set only while the server is not draining.
- **`SseStream`** (interface):
  - `onClose(cleanup)` registers cleanup to run once when the stream ends.
  - `end()` ends the stream from the server side with a jittered `retry:` field, so the client reconnects and re-reads.
- **`endSseStreams()`**: Ends every open stream in this process, each with a jittered `retry:` delay. It is meant to run once the shutdown delay is over.
- **`admit` / `release`** (private): Track `openTotal` and the `openPerUser` map. A full process gets a 503 via `rejectServiceUnavailable`. A user at their share gets a 429 with `Retry-After` of 30 s.
- **Module state**: the `drainers` set holds one drain callback per open stream. The constants are `REVERIFY_INTERVAL_MS` (30 s), `PER_USER_RETRY_AFTER_SECONDS` (30), and a `retry:` range of 1000–5000 ms (upper bound exclusive).

## Relationships
- `src/infrastructure/http/config.ts`: `sseConfig()` supplies `NODE_SSE_MAX_STREAMS` and `NODE_SSE_MAX_STREAMS_PER_USER`.
- `src/infrastructure/http/errors.ts`: `rejectServiceUnavailable` sends the 503 when the process is full.
- `src/infrastructure/http/response.ts`: `generateRateLimited` and `rejectResponse` build and send the per-user 429.
- `src/infrastructure/runtime/readiness.ts`: `isServerDraining()` decides whether to offer keep-alive.
- `src/infrastructure/runtime/server-lifecycle.ts`: By the file's own docs, `endSseStreams` is called after the shutdown delay, because closing the HTTP server waits on streams that never end on their own.
- `src/modules/notifications/services/stream.ts` and `src/modules/observability/services/stream.ts`: These are the stream owners. They own the frames, heartbeat and registry, and call `openSseStream` and use the returned handle.
- `tests/unit/infrastructure/http/sse.test.ts` and `tests/unit/infrastructure/runtime/server-lifecycle.test.ts`: These cover this file's behavior and its use at shutdown.

## Notes
- `reverify` is a plain callback, so this file knows nothing about how a caller is authenticated. A rejected promise counts as "not allowed" and ends the stream.
- Teardown is idempotent. A revoked stream ends itself, and the later `close` event would otherwise free the slot twice.
- Teardown frees the slot, removes the drainer, clears the timer, and runs the registered cleanups.
- Caps and drain bookkeeping are in-memory and per process. Nothing is shared across copies.
- Drain jitter uses `randomInt`, so the clients of one stopped copy do not all reconnect in the same second.
- `endSseStreams` iterates `drainers` while each drain deletes its own entry. This is safe for a `Set`.
