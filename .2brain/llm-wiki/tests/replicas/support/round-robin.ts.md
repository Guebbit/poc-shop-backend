---
source: tests/replicas/support/round-robin.ts
source_sha256: d2a16309dabd8c0ddbcdf6ef178fe71a97712514d6f6466b5a5c74d426ecdb21
context_sha256: 0acbf4c316000b255e95fd1f2b3db2ab1073fd939610b63c559853960178852f
<<<<<<< HEAD
generated_at: 2026-12-14T15:56:01.353884+00:00
=======
generated_at: 2026-12-19T06:31:17.495783+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/round-robin.ts

## Purpose
<<<<<<< HEAD
A small in-test load balancer for the multi-copy replica suite. It distributes each request round-robin across the copies whose `/readyz` answers 200, using pooled keep-alive sockets. It deliberately behaves like a real edge, so faults such as a stopping copy still receiving traffic, or a reused socket hitting a closed one, surface as they would in front of Kubernetes.

## Key elements
- `Target` — `{ name, port }` for one copy (on 127.0.0.1); `name` is used in the spread report.
- `RoundRobinProxy` — the handle returned by the proxy:
  - `port`: the port clients talk to.
  - `servedBy()`: map of requests answered per target name.
  - `failures()`: counts of proxy-generated `badGateway` (502) and `unavailable` (503).
  - `readyNames()`: names found ready by the last poll.
  - `stop()`: stops polling, destroys the agent, closes all connections and the listener.
- `startRoundRobinProxy(targets)` — starts the proxy. `targets` is a function re-read on every poll and every pick, so copies added or restarted join without a new proxy.
- `isReady(port)` (internal) — GET `/readyz` with a 1000 ms timeout and no agent. Only a 200 counts as ready. Any error or timeout counts as not ready.
- `pollForever` / `poll` (internal) — poll all targets concurrently, then wait `READINESS_POLL_MS` (250 ms), then poll again.
- `pick` (internal) — filters to ready targets and advances a cursor once per request.

## Relationships
- Neighbor `tests/replicas/support/copies.ts` is the other support file in this suite. The `Target[]` the proxy takes is the list of copies that file manages. This file does not import it, so the link is by the `Target` shape only.

## Notes
- The proxy listens on port 0 and reports the OS-assigned port. The caller boots the copies afterwards, naming that port, so no free port is picked and left for a copy to race for.
- Polling is sequential (the next poll starts only after the last finishes), so a slow answer cannot arrive after a newer verdict and mark a stopping copy ready.
- A target that has never been polled is not ready.
- When no target is ready, the proxy returns 503. An upstream connection error returns 502 if headers have not been sent.
- Responses are streamed with `pipe`, never buffered, so live streams arrive frame by frame.
- A reset mid-body (`aborted` or `error` on the upstream answer) counts as one `badGateway` and destroys the client response. Without this, `pipe` would forward no error and the client would wait for its timeout.
- Requests are counted in `servedBy` when upstream response headers arrive, not when the body completes.
- `x-forwarded-for` is set to the incoming header (if any) plus the client's remote address.
- `servedBy()` and `failures()` return the live internal objects, not copies.
=======
A small in-test HTTP load balancer for the multi-copy replicas suite. It sends each request round-robin to the copies whose `/readyz` currently answers 200, over pooled keep-alive sockets. It mimics a real edge (such as one in front of Kubernetes) so edge-visible faults show up in tests. Examples are a stopping copy that still gets traffic, and a reused socket that hits a closed one.

## Key elements
- `Target` — `{ name, port }` for a copy on `127.0.0.1`. The name is used in the spread report.
- `RoundRobinProxy` — the handle returned by the proxy:
  - `port`: the port clients talk to.
  - `servedBy()`: map of target name to the number of requests it answered.
  - `failures()`: `{ badGateway, unavailable }` counts of 502 and 503 answers the proxy produced itself.
  - `readyNames()`: names found ready by the last poll.
  - `stop()`: stops polling, destroys the agent, closes all connections and the listener.
- `startRoundRobinProxy(targets)` — the only function exported besides the types. It takes a `() => Target[]` getter and resolves to a `RoundRobinProxy` once the listener is bound.
- `isReady(port)` — internal. It does a `GET /readyz` with `agent: false` and a 1000 ms timeout. Only a 200 counts as ready, and any error or timeout counts as not ready.
- Internal `poll` / `pollForever` — refresh readiness for all targets concurrently, then wait `READINESS_POLL_MS` (250 ms) before polling again.
- Internal `pick` — filters targets to those marked ready, advances a cursor and indexes `live[cursor % live.length]`.

## Relationships
`copies.ts` is the graph neighbor. This file doesn't import it, so it only knows the `Target` shape (name and port). The `targets` getter is how the copy-management side feeds it. The getter is called on every poll and every pick, so a copy that is added or restarted joins without a new proxy.

## Notes
- The proxy listens on port 0 and reports the OS-assigned port. The caller then boots the copies using that port, so no free port is chosen up front for a copy to race for.
- Polls are serialized: the next one is scheduled only after the previous finishes. A slow answer therefore can't land after a newer verdict and mark a stopping copy ready.
- A target that has never been polled is not ready.
- With no ready target, the proxy answers 503 and increments `unavailable`.
- An upstream request error answers 502 if headers haven't been sent, and increments `badGateway`.
- A mid-body upstream reset (`aborted` or `error`) destroys the client response and counts once as `badGateway`, because `pipe` doesn't forward errors.
- Responses are piped, not buffered, so live streams reach the client frame by frame.
- `served` is incremented when upstream response headers arrive, not when the body finishes.
- The proxy appends the client's address to `x-forwarded-for`.
- `servedBy()` and `failures()` return the live internal objects, not copies.
- Request lines are forwarded with the original `path` and `method`, and all incoming headers are passed through.
>>>>>>> core
