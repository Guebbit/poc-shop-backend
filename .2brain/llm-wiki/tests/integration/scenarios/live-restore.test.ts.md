---
source: tests/integration/scenarios/live-restore.test.ts
source_sha256: 657fbf136443221e585bbe2929827ad14ea000e638a27e17945a42def1a28953
context_sha256: 8f971e393682fb64cec2593347fd986821008012a293f798aed6ef3205a322d9
generated_at: 2026-12-14T15:48:44.597317+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scenarios/live-restore.test.ts

## Purpose
Integration test that verifies *when* the live demo entry (`scenarios/support/demo.ts`) consults its broker gate during a database restore: wait for quiet before the first snapshot, and empty the broker before every restore write. It runs against a real test database and a recording gate in place of a real broker (the broker itself is covered elsewhere, in `tests/broker/live-broker.test.ts`). It also checks that Redis rate-limit counters are cleared on each completed restore.

## Key elements
- `mockEvents` / `mockClearedCounters`: module-level logs of the ordered events (`quiesce`, `capture`, `purge`, `write`) and of the Redis URLs passed to each counter clear.
- `jest.mock('@scenarios/support/database-snapshot')`: wraps the real `captureDatabase` and `restoreDatabaseCopy` to log `capture` / `write` before delegating.
- `jest.mock('@infrastructure/http/middlewares/rate-limit-store')`: replaces `clearRateLimitCounters` with a recorder that returns `{ status: 'cleared', deleted: 0 }`.
- `recordingGate(quiesce?)`: a `BrokerGate` that logs `quiesce` / `purge` calls. The quiesce behavior can be overridden, for example to reject.
- `appWith(gate?)`: builds a throwaway Express app and calls `installDemo(app, resolveJobs(enabledModules), gate)`.
- The single `describe`/`it` case ("a restore with a broker gate") sends `POST /__test/restore` with `{ scenario: 'blank' }` through six steps:
  1. A quiesce that rejects gives a 500 and only `['quiesce']` is logged.
  2. A working gate gives 204 and `['quiesce', 'capture', 'purge', 'write']`.
  3. Two replays give `['purge', 'write', 'purge', 'write']`, with no further quiesce.
  4. No gate gives only `['write']`.
  5. A purge throwing `BrokerUnavailableError` gives 503, the error message mentions the management API, and no `write` happens.
  6. The four completed restores each cleared counters using `redis://127.0.0.1:6379`.

## Relationships
- `scenarios/support/demo.ts`: the unit under test. Provides `installDemo`, `BrokerUnavailableError` and the `BrokerGate` type.
- `src/kernel/registry.ts`: `resolveJobs` supplies the jobs passed to `installDemo`.
- `src/modules.ts`: `enabledModules` is the input to `resolveJobs`.
- `tests/support/setup-test-db.ts`: `setupTestDb()` provides the real database.
- `tests/support/environment.ts`: `setEnvironment` sets `NODE_RATE_LIMIT_REDIS_URL` for the test.
- `tests/unit/scripts/ops/reencrypt.test.ts`: it is a graph neighbor, but this file shows no direct interaction with it.

## Notes
- Everything is deliberately one test case. `demo.ts` keeps its built snapshots in module state (`copies`), so "first restore builds, later ones replay" depends on step order and cannot be split into independent cases.
- Step 1 leaves no snapshot behind, so step 2 builds again (hence `capture` reappears).
- Step 5's `quiesce` resolves, but `purge` rejects. This is why the 503 case still proves nothing is written.
