---
source: tests/replicas/rolling-restart.test.ts
source_sha256: 884a65d520909ddf626054c37d936a339838f071d0db5f50ca2a14b429afc60d
context_sha256: 28d3c575b47970cfc7c2a4bc8a759ba367508c9c6dddeeb3476e94b098671199
generated_at: 2026-12-14T15:54:13.359164+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/rolling-restart.test.ts

## Purpose
An integration test for a rolling restart behind a load-balancing proxy. Three copies of the app are stopped and started one at a time while steady traffic runs through the proxy. The balancer learns a copy is leaving only by polling `/readyz`, so the test checks that the lame-duck delay (`NODE_SHUTDOWN_DELAY_MS`) keeps the copy serving long enough. The proxy must count no 502 and no 503, and every request must be answered 200.

## Key elements
- `COPIES` (3), `DELAY_MS` (1000), `LOADERS` (4), `LOADER_PAUSE_MS` (20): test parameters. The delay is meant to span at least four of the proxy's 250 ms readiness polls.
- `jest.setTimeout(...)`: sized from `COPIES * BOOT_TIMEOUT_MS * 2` plus 180 s of margin, since each copy boots twice and stops once, sequentially.
- `Traffic` / `startTraffic(base)`: runs several loaders that send `GET /` through the proxy until stopped. It records answered statuses and request errors (reset or refused connections) separately. `stop()` halts the loaders and resolves after the last request.
- `startSlowPost(port, bearer)`: opens a `POST /notes` directly to one copy, writes half the body, and returns `status` and `finish()`. `finish()` sends the second half, so the request is in flight during shutdown.
- `restart(replicas, copy, bearer)`:
  1. Opens a slow POST and waits 100 ms.
  2. Calls `copy.stop()`.
  3. Waits `DELAY_MS + 500` ms, then finishes the POST and awaits the status and the stop.
  4. Starts the copy again.
  5. Polls `replicas.proxy.servedBy()` until the proxy sends that copy traffic again, then returns the slow POST's status.
- The single `it` case runs inside `withReplicas`. It signs up and logs in, promotes the account to `support`, runs the restarts, then asserts.

## Relationships
- `tests/replicas/support/copies.ts`: provides `withReplicas`, `BOOT_TIMEOUT_MS` and the `Copy` and `Replicas` types. These supply the copies and the proxy (`port`, `servedBy()`, `failures()`), plus each copy's `stop`, `name` and `port`.
- `tests/replicas/support/client.ts`: provides `call`, `jsonHeaders` and `signUpAndLogIn` for HTTP requests and account setup.
- `tests/replicas/support/run-process.ts`: `runSupportProcess` runs a support script against the shared stores to give the account the `support` role.
- `tests/support/eventually.ts`: `retryUntil` (imported as `@tests/eventually`) waits, with a timeout and a 100 ms interval, for a restarted copy to receive traffic.
- `src/infrastructure/adapters/logger.ts`: listed as a graph neighbor, but the file does not import it directly.

## Notes
- The environment sets `NODE_SHUTDOWN_DELAY_MS` to 1000 and `NODE_RATE_LIMIT_MAX` to `'1000000'`. Without the rate-limit override, the steady load would hit the default per-address budget and get 429s.
- Notes are staff-authored and sign-up creates a customer, so the account is promoted to `support` before the slow POSTs.
- The slow POST is sent straight to the copy, not through the proxy. It is finished only after the delay has passed, so it ends while the listener is closed and the copy drains. Each is expected to return 201.
- `traffic.stop()` runs in `.finally`, so a failed restart cannot leave loaders running and hang the jest process.
- Assertions:
  - The proxy's failures equal `{ badGateway: 0, unavailable: 0 }`.
  - There are no request errors.
  - Every status is 200.
  - Every slow POST returned 201.
  - More than 100 requests were served (the load really ran).
  - `servedBy().size` equals `COPIES`, so every copy served traffic.
- Related doc, per the file header: `docs/operate/health-checks.md#shutting-down-behind-a-load-balancer`.
