---
source: tests/unit/infrastructure/http/sse.test.ts
source_sha256: 7c914e0450d85f26e40a8262de6139dd1dda9870655a8995a6be307db0bdaae4
context_sha256: 92846fe352288248f86d4a88918794cc18d04b3743f7f460c8d7e47d301fa38b
generated_at: 2026-12-14T16:25:40.278066+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/sse.test.ts

## Purpose
Unit tests for the shared SSE opener in `@infrastructure/http/sse`. They cover the response headers, the fail-closed permission recheck, the run-once teardown, the per-user and global stream caps, and the shutdown helpers. Timers are faked and the Express `Response` is hand-built, so every header and timer interval can be asserted exactly.

## Key elements
- **`makeResponse()`**: builds a stub `Response` that records headers set via `setHeader` and the handlers registered with `on('close')`. It exposes `status`, `flushHeaders`, `write` and `end` as mocks, plus a `disconnect()` that fires the close handlers. Every fake is pushed onto `made`.
- **`made` and the `afterEach` hooks**: each `describe` disconnects every response it created, so per-user counts start at zero. The hooks also clear mocks and restore real timers.
- **`REVERIFY_INTERVAL_MS`** (30,000): the recheck interval, deliberately copied into the test so a change in the source is noticed.
- **Mocks**:
  - `isServerDraining` is a `jest.fn` that returns `false`.
  - `rejectResponse` and `rejectServiceUnavailable` are replaced while the rest of their modules stays real (`requireActual`).
- **`describe('openSseStream')`**:
  - Status 200, the four event-stream headers (`Content-Type`, `Cache-Control`, `Connection`, `X-Accel-Buffering`) and a `flushHeaders` call.
  - No `Connection` header while the server is draining.
  - The stream stays open while the recheck returns true.
  - The stream ends once and runs cleanup once when the recheck returns false or rejects (fail-closed).
  - All `onClose` cleanups run on disconnect, and rechecking stops.
- **`describe('the stream caps')`**: uses `setEnvironment` to set `NODE_SSE_MAX_STREAMS_PER_USER` and `NODE_SSE_MAX_STREAMS`.
  - Past the per-account cap, `openSseStream` returns no stream (asserted with `toBeUndefined`) and calls `rejectResponse` with 429 and a `RATE_LIMITED` error carrying a numeric `retryAfter`. No status or flush is sent.
  - Accounts are counted separately.
  - Past the process-wide ceiling, `rejectServiceUnavailable` is called.
  - The slot is freed on client close, and freed only once when a recheck ends the stream.
- **`describe('endSseStreams')`**:
  - Each open stream gets a `retry: <n>\n\n` frame, is ended, and has its cleanup run.
  - The retry delay is jittered within 1000 to under 5000 ms.
  - Slots are freed, and a later client close does not run cleanup twice.
  - Streams that already closed are left untouched.
- **`describe('SseStream.end')`**: starts a per-stream end that sends the reconnect hint to one client, ends it and runs every cleanup once. The remaining cases are not covered here.

## Relationships
- Tests `openSseStream` and `endSseStreams` from `src/infrastructure/http/sse.ts`, and the `SseStream` it returns (`onClose`, `end`).
- Mocks `src/infrastructure/runtime/readiness.ts` (`isServerDraining`). The real phase is module state that cannot be reset, so a stub lets one test drain and the next serve.
- Partially mocks `src/infrastructure/http/response.ts` (`rejectResponse`) and `src/infrastructure/http/errors.ts` (`rejectServiceUnavailable`). The tests assert only which refusal is chosen and for whom, not how it is built.
- Uses `asStub` from `tests/support/stub.ts` to type the fake `Response`.
- Uses `setEnvironment` from `tests/support/environment.ts` to set the cap limits.

## Notes
- Each test must disconnect its responses in `afterEach`, because the stream counts are module state shared across tests.
- The suite checks that teardown runs once: a socket `close` after `end()` must not repeat cleanup or release a second slot.
- The tests use `jest.advanceTimersByTimeAsync` so promise-based rechecks resolve between timer ticks.
