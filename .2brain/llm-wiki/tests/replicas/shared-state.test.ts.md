---
source: tests/replicas/shared-state.test.ts
source_sha256: 70139aac2f1dbcb5798b65d4e6222e35d838a822cc59a48b3d2f6b7f3b6d422b
context_sha256: a99ee273ddd2f02b14cf88b120b4006d670fe91a22792496f810a7d48c364465
generated_at: 2026-12-15T06:40:52.809200+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/shared-state.test.ts

## Purpose
A multi-copy integration suite that checks three pieces of state live in the shared stores (Redis and the backing stores) rather than inside any one app copy: the rate-limit budget, the session, and the idempotency ledger. A single-process test can't tell a shared counter from a private one. Each case ends on a control that fails if the rig is broken, so "shared" can't be the result of one copy doing all the work.

## Key elements
- `COPIES` (3): number of app copies behind the proxy. `jest.setTimeout` is set to `COPIES * BOOT_TIMEOUT_MS + 120_000`, because copies boot sequentially and the margin covers a Redis image pull.
- `NOTE`: a valid note body used for the raced write.
- `keyPrefix()`: returns a rate-limit Redis key prefix unique per run (`replicas-test-<pid>-<timestamp>`). A shared Redis remembers earlier runs, so a second run inside the window would start with a spent budget.
- `beforeAll`: throws if neither a container engine nor `NODE_TEST_REDIS_URL` is available. It never skips. Otherwise it calls `startRedis()`. `afterAll` stops Redis.
- Test "spends one rate-limit budget across every copy": configures `NODE_RATE_LIMIT_*` env (Redis URL, prefix, max 5, 60s window). It fires 30 concurrent requests through the proxy and expects exactly 5 `200`s and 25 `429`s. The control is that the proxy's `servedBy()` spread has at least 2 entries.
- Test "lets a session started on one copy be used, refreshed and ended on the others":
  - Signs up and logs in through the proxy, then checks the bearer token against `/account` on every copy directly.
  - Refreshes on copy 1 via `/account/refresh`, and expects copy 0 to accept the new token.
  - Logs out on copy 2, then expects the original bearer to get `401` on copy 0.
- Test "runs one write once when the same Idempotency-Key reaches two copies at once":
  - Signs up a user and promotes it to `support` with `runSupportProcess` and `tests/replicas/support/grant-role.ts`, because notes are staff-authored.
  - Sends the same `POST /notes` with one `idempotency-key` to copies 0 and 1 concurrently.
  - Expects exactly one `201` that isn't a replay. The other must be a replay or a `409`.
  - Lists notes via copy 2 and expects exactly one item.

## Relationships
- `tests/replicas/support/redis.ts`: `startRedis` / `TestRedis` provide the Redis used for the rate-limit store and its teardown.
- `tests/replicas/support/copies.ts`: `withReplicas` boots the copies and proxy and exposes the proxy (its port and `servedBy()`), `copies`, `direct(index)` and `environment`. `BOOT_TIMEOUT_MS` sets the timeout.
- `tests/replicas/support/client.ts`: `call` (HTTP helper returning `status`, `body` and `replayed`), `jsonHeaders` (auth headers) and `signUpAndLogIn` (returns `bearer` and `cookie`).
- `tests/replicas/support/run-process.ts`: `runSupportProcess` runs the role-granting script against the replicas' environment.
- `tests/support/container-engine.ts`: `containerEngineAvailable` gates whether Redis can be started in a container.

## Notes
- The suite deliberately fails instead of skipping when no Redis source is available.
- The session test's comment says "the old token must die on copy 0". The assertions check that the refreshed token works on copy 0 and that the original bearer gets `401` on copy 0 after logout.
- Response bodies are cast to the expected contract shapes (`{ token }`, `{ id }`, `{ items }`) without runtime validation.
