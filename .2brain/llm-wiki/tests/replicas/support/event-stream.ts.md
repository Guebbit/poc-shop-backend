---
source: tests/replicas/support/event-stream.ts
source_sha256: 9ddd0d8ee06fcee73c9c91a42701e558e0817b5b07a8a79f992306fe51716477
context_sha256: 5348696a18e32d262bad81b3f9155666a7f2bedd957f1f90208bcc4b98c53420
generated_at: 2026-12-14T15:55:28.476449+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/event-stream.ts

## Purpose
A test helper that holds open a Server-Sent Events stream against one specific copy (replica) of the app, accumulates what it receives as text, and lets a test wait for a named event. It uses plain `fetch` so tests observe exactly what a copy puts on the wire. It supports the multi-copy test suite (see `docs/operate/hosting.md#the-multi-copy-suite`).

## Key elements
- `HeldStream` (interface): handle for an open stream.
  - `received()` returns everything received so far as one string.
  - `waitForEvent(event, timeoutMs)` resolves once a frame named `event` has arrived, and rejects after `timeoutMs`.
  - `close()` aborts the connection and resolves once the background read loop has finished.
- `openEventStream(base, path, cookie)`: sends a `fetch` to `${base}${path}` with the given `Cookie` header and an `AbortController` signal. It resolves to a `HeldStream`, and throws if the response status isn't 200 or there is no body. A recursive `pump` then reads the body, decodes it with `TextDecoder` in streaming mode, and appends to an internal string buffer.

## Relationships
- `tests/support/eventually.ts`: `waitForEvent` is built on `retryUntil` (imported via the `@tests/eventually` alias). It polls every 50 ms until the event shows up or the timeout expires.
- `tests/replicas/notification-fanout.test.ts`: a multi-copy test of this kind is the natural consumer, since it opens streams on individual copies. This is inferred from the file's purpose and the neighbor graph, not from visible code.
- `k8s/drill.ts`: no interaction is visible in this file.

## Notes
- `base` must be the URL of a single copy, because a stream is held by the copy that accepted it. A load-balanced URL would defeat the purpose.
- Event detection is a substring match for `event: <name>\n`. It does not parse SSE frames, and it matches against all text received so far.
- Read errors are swallowed (`.catch(() => undefined)`), so an aborted or dropped connection ends the read loop silently. This is also why `close()` can safely await it.
- On timeout, the rejection message from `waitForEvent` includes the received text, which helps debugging.
- The caller must supply an already logged-in session cookie.
