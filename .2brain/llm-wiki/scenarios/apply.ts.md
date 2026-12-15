---
source: scenarios/apply.ts
source_sha256: 3c259bed1def58ab3c98520b3fdad120551c5d40f61b5585cbd479a255f68789
context_sha256: 7549e07f68303a774d4c9e9504235dac57fed730388702f9e0323311c438d787
generated_at: 2026-12-14T10:03:25.973016+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/apply.ts

## Purpose
The CLI runner behind `npm run scenario:apply` (and `scenario:apply:reset`). It seeds the database with data (`db:sync` owns schema). It boots the real app in-process, applies safety gates, connects, and makes one call into `buildScenario`. It holds no scenario internals. It exists so a fresh dev, test or container database can be populated with a demo scenario (default `shop`), including history created by driving the real API endpoints.

## Key elements
- **`reset`**: set by the `--reset` flag. It empties the database before building instead of refusing a non-empty one.
- **`scenarioArgument`**: the single positional CLI argument, taken as the scenario name.
- **`describeTo`**: set by `--describe-to=<file>`. It writes the accounts and subject ids as JSON, which the demo profile's `GET /__test/scenario` serves. It writes to a file because `npm run` pollutes stdout.
- **`bootAppInProcess()`**: dynamically imports `../src/app`, calls `createApp()`, and runs `boot()` only (never `start()`). It records the instance in the module-level `app` so cleanup can stop it.
- **`seed()`**: the main flow:
  1. Reject an unknown scenario name with a warning and return.
  2. Boot the app.
  3. Read the seed marker.
  4. Decide whether to rebuild (`--reset`, or the marker is `running`), skip, or seed fresh.
  5. Call `buildScenario(name, app)`.
  6. Clear the cache.
  7. Optionally write the description file.
  8. Write the `done` marker.
- **Top-level gate**: only runs when `isRelaxedEnvironment()` is true (`development` or `test`). Otherwise it logs a warning and exits 1. It then runs `runScript(undefined, seed, cleanup)` and forces `process.exit(process.exitCode ?? 0)`.

## Relationships
- **`scenarios/index.ts`**: provides `DEFAULT_SCENARIO`, `isScenarioName` and `buildScenario`, the registry of what gets built.
- **`scenarios/accounts.ts`**: `describeSeed` produces the JSON for `--describe-to`.
- **`scenarios/support/database-snapshot.ts`**: provides the seed marker helpers (`SEED_MARKER_COLLECTION`, `readSeedMarker`, `writeSeedMarker`) plus `emptyDatabase` and `isDatabaseEmpty`.
- **`scenarios/support/scripted-environment.ts`**: imported early for its side effects (lifts rate-limit budgets, pins mail, broker and bank-transfer settings). It supplies `deploymentRateLimitRedisUrl`.
- **`scenarios/support/development-doubles.ts`**: a side-effect import that registers the doubles a seed drives, such as the mail log.
- **`scripts/run-script.ts`**: `runScript` wraps `seed` with the environment gate and cleanup.
- **`src/app.ts`**: `createApp()` and `boot()`/`stop()` are used to run the app in-process.
- **`src/infrastructure/adapters/cache.ts`**: `clearCache()` runs after seeding.
- **`src/infrastructure/adapters/logger.ts`**: all output goes through `logger`.
- **`src/infrastructure/config/dotenv.ts`**: imported first to load the environment.
- **`src/infrastructure/http/middlewares/rate-limit-store.ts`**: `clearRateLimitCounters` runs on a rebuild.
- **`src/infrastructure/runtime/config.ts`**: `isRelaxedEnvironment` and `nodeEnvironment` drive the environment gate.
- **`src/infrastructure/runtime/mongoose-boot.ts`**: imported before any model loads so Mongoose defaults apply at schema build.

## Notes
- **Import order matters.** dotenv comes first, then scripted-environment, then mongoose-boot, then the development doubles. All come before anything that reads the environment or loads models.
- **Seed marker lifecycle.** `running` is written before the first write and `done` is the very last write. A boot that finds `running` treats the previous seed as dead and rebuilds. The wipe keeps the marker collection, so a crash mid-wipe is still detected.
- **Skip is not a failure.** If the database already holds data (marker `done`, or non-empty without a marker), it logs and returns with exit 0. The compose command is `npm run db:bootstrap && <start server>`, so a non-zero exit would stop the container.
- **Rate-limit reset is Redis-only.** It uses SCAN + DEL under the limiter's prefix, never FLUSHALL. If `NODE_RATE_LIMIT_REDIS_URL` is absent or Redis is unreachable, it only warns. In-memory counters in a running server cannot be reached.
- **The cache clear fails open.** An unreachable Redis produces a warning, not an error, because the module fixtures wrote straight to Mongo and cached answers may be stale.
- **Passwords are plaintext on purpose.** The model pre-save hook hashes them.
- **Forced exit.** `process.exit` is used because `stop()` cannot vouch for every handle left by importing the app (OTel, third-party timers). `stop()` has already flushed analytics and tracing.
- **Gate before `runScript`.** The `NODE_ENV` check comes first so `runScript`'s own environment gate does not mask the reason for refusal. Seeded accounts carry public passwords, which is why `staging`, `production` and unset all refuse.
- **Orphaned doc comment.** The long "Cleanup lives in the runner's `finally`…" comment sits above a second comment block and the gate, not directly above the `runScript` call it describes.
