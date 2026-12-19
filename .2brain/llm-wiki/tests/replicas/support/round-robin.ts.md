---
source: tests/replicas/support/round-robin.ts
source_sha256: d2a16309dabd8c0ddbcdf6ef178fe71a97712514d6f6466b5a5c74d426ecdb21
context_sha256: 0acbf4c316000b255e95fd1f2b3db2ab1073fd939610b63c559853960178852f
generated_at: 2026-12-19T12:38:51.696588+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/round-robin.ts

## Purpose
A small in-test HTTP load balancer for the multi-copy replicas suite. It does per-request round robin over the copies whose `/readyz` answers 200, using pooled keep-alive sockets. It is meant to behave like a real edge, so edge-related faults show up in tests: a stopping copy still receiving traffic, or a reused socket hitting a closed one.

## Key elements
- `Target`: `{ name, port }` for one copy, listening on 127.0.0.1.
- `RoundRobinProxy`: the handle returned by the starter.
  - `port`: the port clients use.
  - `servedBy()`: per-target-name count of requests answered.
  - `failures()`: counts of `badGateway` (502, upstream error) and `unavailable` (503, no ready target).
  - `readyNames()`: names found ready by the last poll.
  - `stop()`: stops polling, destroys the agent, closes all connections and the listener.
- `startRoundRobinProxy(targets)`: starts the proxy. `targets` is a function, re-read on every poll and on every pick.
- `isReady(port)` (internal): GET `/readyz` with a 1s timeout and no pooling. Any error or timeout counts as not ready.

## Behavior
- Listens on port 0 and reports the OS-assigned port. The caller then boots the copies using that port, so no port is picked and left free for something else to grab.
- Polling runs every 250 ms (`READINESS_POLL_MS`). The next poll is scheduled only after the previous one finishes, so a slow answer can't land after a newer verdict and mark a stopping copy ready. A target that has never been polled counts as not ready.
- Each request goes to the next ready target. If none is ready, the proxy answers 503.
- Requests are forwarded through one shared keep-alive `http.Agent`, with `x-forwarded-for` extended by the client's remote address.
- Responses are piped, not buffered, so live streams reach the client frame by frame.
- If the upstream resets mid-body, the proxy destroys the client response and counts one 502, even if both `aborted` and `error` fire. An upstream connection error counts a 502. It writes a 502 head only if headers haven't been sent.

## Relationships
`tests/replicas/support/copies.ts` is its graph neighbor. The file's own doc says the caller boots the copies after the proxy, naming the proxy's port, and supplies the `targets()` list. That list can change as copies are added or restarted. The file itself doesn't import `copies.ts`, so the link is conceptual. `Target` is the shape the copies must be described in.

## Notes
- Counts in `servedBy()` are incremented when upstream response headers arrive, not when the body finishes.
- The `servedBy()` and `failures()` accessors return live mutable state, not snapshots.
