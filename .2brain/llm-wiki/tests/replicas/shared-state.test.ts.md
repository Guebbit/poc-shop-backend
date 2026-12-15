---
source: tests/replicas/shared-state.test.ts
generated_at: 2026-12-14T15:54:29.194855+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/shared-state.test.ts

## Purpose
A multi-copy integration suite that checks three pieces of state live in the shared stores rather than inside any one app copy: the rate-limit budget, the session, and the idempotency ledger. A single-process test can't tell a shared counter from a private one, so each case runs several copies behind a proxy. The module doc points to a "multi-copy suite" section of a replicas-testing doc.

## Key elements
- `COPIES = 3`: number of copies behind the proxy. `jest.setTimeout` is `COPIES * BOOT_TIMEOUT_MS + 120_000`, because copies boot one after another and the margin covers a Redis pull.
- `NOTE`: a valid note body used for the idempotency race.
- `keyPrefix()`: a Redis key prefix unique per run (pid plus timestamp), so a previous run's spent budget doesn't carry over.
- `beforeAll`: throws if neither a container engine nor `NODE_TEST_REDIS_URL` is available (it deliberately refuses to skip), then calls `startRedis()`. `afterAll` stops Redis.
- Test 1, rate limit: starts 3 copies with `NODE_RATE_LIMIT_*` env pointing at Redis (max 5, 60s window). It fires 30 concurrent requests through the proxy and expects exactly 5 `200`s and 25 `429`s. The control is that the proxy's `servedBy()` set has size >= 2.
- Test 2, session: signs up and logs in through the proxy. It then checks the bearer token on every copy directly, refreshes on copy 1, and expects the new token to work on copy 0. It logs out on copy 2 (`204`) and expects the old bearer to get `401` on copy 0.
- Test 3, idempotency: promotes the user to `support` by running a `grant-role.ts` support script, since sign-up creates a customer and notes are staff-authored. It sends the same `POST /notes` with one `idempotency-key` to copies 0 and 1 at once. Exactly one answer must be a non-replayed `201`. The other must be `replayed` or `409`. A list read from copy 2 must show exactly one note.

## Relationships
- `tests/replicas/support/redis.ts`: `startRedis` / `TestRedis` provide the shared Redis, giving `url` and `stop()`.
- `tests/replicas/support/copies.ts`: `withReplicas` boots the copies and the proxy. The replicas object it passes exposes the proxy (port and `servedBy()`), `copies`, `direct(index)` and `environment`. `BOOT_TIMEOUT_MS` sets the timeout.
- `tests/replicas/support/client.ts`: `call`, `jsonHeaders` and `signUpAndLogIn` are the HTTP helpers and the auth setup.
- `tests/replicas/support/run-process.ts`: `runSupportProcess` runs the `grant-role.ts` support script with the replicas' environment.
- `tests/support/container-engine.ts`: `containerEngineAvailable` decides whether Redis can be started in a container.

## Notes
- Every case ends on a control that fails if the rig is broken: either the proxy spread shows at least two copies answered, or the assertions target other copies by index. This stops a single copy doing all the work from passing as "shared".
- The session test checks `/account` on every copy directly, bypassing the proxy, so each copy is exercised.
- The idempotency test accepts either a replay or a `409` (in flight) for the losing request.
