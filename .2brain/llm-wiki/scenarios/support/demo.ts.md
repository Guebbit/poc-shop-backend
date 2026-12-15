---
source: scenarios/support/demo.ts
generated_at: 2026-12-14T10:08:32.014806+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/demo.ts

## Purpose
The control surface for the two `scenarios/` entries that serve the paired frontend's e2e suite: `run-server.ts` (`npm run demo`, in-memory) and `run-live.ts` (`npm run e2e:live`, real Mongo, Redis and RabbitMQ). Each hands `installDemo` and `restoreScenario` to `createApp`. It mounts `/__test/*` routes that restore named scenarios, expose logins and ids, read the outbox, move the clock and trigger jobs. Nothing under `src/` knows it exists, so a deployed backend has no such routes. There is no auth, because both entries bind loopback only and refuse a deployment.

## Key elements
- `installDemo(app, jobs, ...)` – mounts the control routes (`createApp`'s `extension.install`). It keeps the Express app for the flow runner and the optional `BrokerGate`. The rest of its body is not shown here.
- `restoreScenario(scenario?)` – public restore. It queues behind any restore already running (`restoreQueue`), so restores never overlap. A failed restore does not block later ones, and each caller still sees its own outcome.
- `runRestore` (internal) – the restore sequence:
  1. `buildOnce`.
  2. Purge the broker.
  3. `restoreDatabaseCopy`.
  4. Clear the outbox and reset the demo clock.
  5. Reset memory and Redis rate-limit counters.
  6. Refresh locale overrides.
  7. Clear the cache.
- `buildOnce` (internal) – builds a scenario once per process and caches a `ScenarioCopy` (name, database rows, `subjects` name→id map). It empties the database, runs `buildScenario` (hashes plus hundreds of HTTP requests through the real flows), quiesces the broker, then captures a snapshot. Later restores replay the snapshot.
- `UnknownScenarioError` – thrown for a scenario name outside the `SCENARIOS` registry, or for a non-string `scenario` field.
- `BrokerUnavailableError` – the broker, or the API that counts in-flight jobs, cannot be reached. The restore answers 503 and the boot refuses.
- `BrokerGate` – the interface the live entry supplies: `quiesce()` and `purge()`. The in-memory demo passes none.
- `describeScenario` – backs `GET /__test/scenario`. It delegates to `describeSeed` with the current scenario's `subjects`.
- `requireClock` – returns the demo clock, or sends a 501 and returns `undefined`.
- `RESTORE_BODY` and `CLOCK_BODY` – zod schemas for `POST /__test/restore` (optional `scenario`) and `POST /__test/clock` (`advanceMs` ≥ 0).
- `jobLevers` – builds a `Map` from URL segment to `JobDeclaration`, replacing `:` with `-` (`reap:orders` → `reap-orders`). A `Map` keeps lookups from hitting inherited properties such as `constructor`.
- Module state: `brokerGate`, `copies`, `currentScenario`, `demoApp`.

## Relationships
- `scenarios/index.ts`: supplies `DEFAULT_SCENARIO`, `isScenarioName` and `buildScenario`.
- `scenarios/accounts.ts`: `describeSeed` supplies the logins, as resolved from the `NODE_SEED_*` overrides.
- `scenarios/support/database-snapshot.ts`: `emptyDatabase`, `captureDatabase`, `restoreDatabaseCopy` and the `DatabaseCopy` type.
- `scenarios/support/demo-clock.ts`: `getDemoClock()` / `DemoClock`. A restore resets the clock, and the clock routes use it.
- `scenarios/support/doubles/mail-outbox.ts`: `readDemoOutbox` serves `GET /__test/emails`. `clearDemoOutbox` runs on restore.
- `scenarios/support/live-broker.ts`: the live entry is the source of the `BrokerGate`. This file takes only the gate's interface, so the exact link is not visible here.
- `src/infrastructure/adapters/cache.ts`: `clearCache` on restore.
- `src/infrastructure/adapters/config.ts`: `mailConfig`. It decides whether the emails route is mounted.
- `src/infrastructure/adapters/limits-redis.ts`: `limitsRedisUrl()` is passed to `clearRateLimitCounters`.
- `src/infrastructure/adapters/logger.ts`: `logger`.
- `src/infrastructure/http/middlewares/rate-limit-store.ts`: `resetMemoryRateLimitCounters` and `clearRateLimitCounters`.
- `src/infrastructure/http/response.ts`: `rejectResponse` sends the 501 refusals.
- `src/infrastructure/i18n/index.ts`: `refreshLocaleOverrides` runs on restore. `src/infrastructure/i18n/overrides.ts` is a neighbor, but its use is not visible in the shown portion.
- `package.json`: the `demo` and `e2e:live` scripts named in the header comment.
- The per-module levers are mounted through `installModuleLevers`, imported from `./doubles/levers.generated`.

## Notes
- The database is never `dropDatabase()`d. That would discard the index builds, so a later write could succeed where a unique index should refuse it. See `emptyDatabase`.
- Emptying happens only on the build path, since `buildScenario` assumes an empty database. A replay's emptying belongs to `restoreDatabaseCopy`.
- Builds are not idempotent (checking out twice makes two orders), hence build once and replay. Concurrent replays of one copy would also collide on `_id`.
- The broker is quiesced before the snapshot, so rows a worker is about to rewrite are not captured. It is purged before the rows go back, so a job queued by the previous spec cannot run against the restored data.
- The clock only moves forward (`advanceMs` is non-negative), and every restore returns it to real time.
- `GET /__test/emails` is mounted only when the mail transport is the in-memory outbox. A live run reads Mailpit instead.
- Job lever names are the declared job names with `:` replaced by `-`.
