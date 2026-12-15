---
source: scripts/db/cache-clear.ts
source_sha256: d97debbbf95e1c2a961b3741e11c316bf2d72daebadd76f5a9870fb1d475f2b5
context_sha256: 0e4b492bc0b8a45aa2f56ee05d31cde2c2a9ce2dbc0f0ea12120272def42c728
generated_at: 2026-12-14T10:20:48.239874+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/db/cache-clear.ts

## Purpose
A hand-run CLI script that removes every cached API response belonging to this app from Redis. The API invalidates its cache on writes it handles itself, but writes that bypass it (`scenario:apply`, scripts under `ops/`, a `mongosh` session) leave stale answers being served until they expire. This script clears them. `scenario:apply` calls it automatically. Run it by hand after any manual database change.

## Key elements
- **Top-level `runScript(...)` call** — the only logic in the file. It is invoked with `void` and an ESLint disable for floating promises, because `runScript` never rejects and reports failure through `process.exitCode`.
  - First argument is `undefined`, so the script never opens Mongo and records no outcome.
  - The main callback calls `clearCache()`, which returns `{ deleted, reachable }`. If `reachable` is false it throws an error saying the cache was **not** cleared and stale responses will persist until their TTL expires. Otherwise it logs `Cache cleared: N keys removed.`
  - The cleanup callback calls `stopCache()`.
- **Usage** (from the header comment):
  - `npm run tool -- db:cache:clear` runs against the compose Redis hostname.
  - `npm run host -- tool -- db:cache:clear` runs against localhost.

## Relationships
- `scripts/run-script.ts` — supplies `runScript`, which wraps the script body, handles errors and exit code, and runs the cleanup callback.
- `src/infrastructure/adapters/cache.ts` — supplies `clearCache` (performs the deletion and reports `deleted` and `reachable`) and `stopCache` (closes the cache connection).
- `src/infrastructure/adapters/logger.ts` — supplies `logger`, used for the success message.
- `src/infrastructure/config/dotenv.ts` — imported first, for its side effect of loading environment config.

## Notes
- Deletion is scoped to `NODE_REDIS_CACHE_PREFIX`, never `FLUSHALL`, so it is safe on a shared Redis.
- `clearCache` fails open by design, for the seeder's benefit. This script deliberately turns an unreachable Redis into an error. Otherwise it would print "0 keys removed" and exit 0 with the cache untouched, which looks the same as an empty cache.
- The dotenv import must stay first so the environment is loaded before the cache adapter is used.
