---
source: scenarios/support/demo.ts
source_sha256: 74d98fed85fbed27abde39023ebd552b4efcfe200b1610569f4849441f31129b
context_sha256: 66b454547b7680a7b91b7d9603eaf46604e2caca754035ca88c0c868dc8df1dd
generated_at: 2026-12-15T05:53:53.077117+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/demo.ts

## Purpose
The control surface for the two `scenarios/` entries that serve the paired frontend's e2e suite: `run-server.ts` (`npm run demo`, in-memory) and `run-live.ts` (`npm run e2e:live`, real Mongo, Redis and RabbitMQ). Each passes `installDemo` and `restoreScenario` to `createApp`. It mounts test-only `/__test/*` routes and restores named scenarios. Nothing under `src/` depends on it, so a deployed backend has none of these routes. There is no auth, because both entries bind to loopback only and refuse a deployment.

## Key elements
- `installDemo(app, jobs, ...)` mounts the control routes. It is `createApp`'s `extension.install`. It also stores the app and an optional `BrokerGate` for later use. The visible part of the file ends partway through its signature.
- `restoreScenario(scenario?)` is the public restore. It queues `runRestore` behind any restore already running, so restores never overlap. A failed restore doesn't block later ones, and each caller still gets its own outcome.
- `buildOnce(name)` builds a scenario into an emptied database once per process. It then quiesces the broker, snapshots the database with `captureDatabase`, and caches the copy. Later restores replay that copy.
- `runRestore` does the following, in order:
  - Builds or fetches the copy.
  - Purges the broker queues.
  - Restores the rows with `restoreDatabaseCopy`.
  - Clears the mail outbox.
  - Resets the demo clock.
  - Resets in-memory and Redis rate-limit counters.
  - Refreshes locale overrides.
  - Clears the cache.
- `describeScenario()` backs `GET /__test/scenario`. It returns the logins from `describeSeed` plus a row id per guarantee name (`subjects`).
- `requireClock(response)` returns the demo clock, or answers 501 and returns `undefined` when the profile has none.
- `jobLevers(jobs)` builds a `Map` from URL segment to `JobDeclaration`, turning `:` into `-` (`reap:orders` becomes `reap-orders`).
- `UnknownScenarioError` is thrown for an unknown scenario name or a non-string `scenario` field.
- `BrokerUnavailableError` means the broker, or the API that counts in-flight jobs, can't be reached. The restore then answers 503 and the boot refuses.
- `BrokerGate` has two methods. `quiesce()` waits until no queue holds a message and no outbox row is pending. `purge()` empties the work, retry and dead-letter queues. Only the live entry supplies one.
- `RESTORE_BODY` and `CLOCK_BODY` are zod schemas for the POST bodies. `CLOCK_BODY` allows only a non-negative `advanceMs`.

## Routes (`/__test/*`)
- `POST /restore` empties the database, restores a named scenario, clears the outbox and returns the clock to real time.
- `GET /scenario` describes the loaded scenario.
- `GET /emails` returns what the app "sent" since the last restore. It is mounted only when the mail transport is the in-memory outbox.
- `GET /clock` returns the demo clock and its lead on real time.
- `POST /clock` moves the clock forward only.
- `POST /jobs/:name` runs one declared job now.
- `GET /jobs` lists the job lever names.
- Each module's own levers are also installed, via `installModuleLevers`.

## Relationships
- `scenarios/index.ts` supplies `DEFAULT_SCENARIO`, `isScenarioName` and `buildScenario`. The build drives real HTTP flows against the stored app.
- `scenarios/accounts.ts` supplies `describeSeed`, which resolves the logins with `NODE_SEED_*` overrides.
- `./database-snapshot` supplies `emptyDatabase`, `captureDatabase`, `restoreDatabaseCopy` and the `DatabaseCopy` type.
- `./demo-clock` supplies `getDemoClock` and the `DemoClock` type.
- `./doubles/mail-outbox` supplies `clearDemoOutbox` and `readDemoOutbox`.
- `src/infrastructure` is used for resetting state and answering requests:
  - `adapters/cache` provides `clearCache`.
  - `adapters/limits-redis` provides `limitsRedisUrl`.
  - `http/middlewares/rate-limit-store` provides `resetMemoryRateLimitCounters` and `clearRateLimitCounters`.
  - `i18n` provides `refreshLocaleOverrides`.
  - `http/response` provides `rejectResponse`.
  - `adapters/config` provides `mailConfig`.
  - `adapters/logger` provides `logger`.
- `scenarios/support/live-broker.ts` is the likely source of the live entry's `BrokerGate`. The visible content doesn't confirm this.

## Notes
- Building is expensive (many password hashes and several hundred HTTP requests) and isn't idempotent, since checking out twice makes two orders. That is why a scenario is built once and then replayed.
- `buildOnce` empties the database only when it actually builds. A replay's emptying is done by `restoreDatabaseCopy`.
- The code never calls `dropDatabase()`. Doing so would discard the index builds, so a unique-index race could succeed when it should be refused.
- The broker is quiesced before the snapshot, so a row a worker is about to rewrite isn't captured. It is purged before the rows are restored, so a job queued by the previous spec can't run against the restored data.
- Clock changes are forward-only. Every restore resets the clock.
- Module state (`copies`, `currentScenario`, `demoApp`, `brokerGate`) is per process.
