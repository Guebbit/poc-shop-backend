---
source: scenarios/support/live-guards.ts
source_sha256: ec95e0207edcbf7f7fa3b05ee0e82b66c4f5a53908300445bb4ee5605a6a4f03
context_sha256: 265c42e4f6ffe33b1535d2522b9980ce72804a6681cc2caaded7169e8cc07e3a
generated_at: 2026-12-14T10:10:23.102754+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/live-guards.ts

## Purpose
Safety gate for the "live entry" (`scenarios/run-live.ts`), which mounts the unauthenticated `/__test/*` control surface over a real Mongo, Redis and RabbitMQ. It refuses to start unless the process is clearly a deliberately started CI runner or laptop reachable only from this host. No single check is sufficient on its own; all three must pass.

## Key elements
- `assertLiveEntryAllowed()` — collects refusals and throws one `Error` (`live entry refused to start: ...`) listing all of them, so a single start attempt reveals every problem. It checks that:
  - `isRelaxedEnvironment()` is true (`NODE_ENV` is `development` or `test`).
  - `mailConfig().NODE_E2E_RUN` is set (the message points to `npm run e2e:live`).
  - `serverConfig().NODE_HOST` is a loopback address.
- `LOOPBACK_HOSTS` (internal) — the accepted `NODE_HOST` values: `127.0.0.1`, `::1`, `localhost`.

## Relationships
- `scenarios/run-live.ts` — the entry the guard protects; its `@module` doc describes the guard as that entry's three refusals.
- `src/infrastructure/adapters/config.ts` — supplies `mailConfig()`, read for `NODE_E2E_RUN`.
- `src/infrastructure/runtime/config.ts` — supplies `isRelaxedEnvironment()` and `serverConfig()`, read for `NODE_HOST`.
- `tests/unit/scenarios/live-guards.test.ts` — unit tests for this module.

## Notes
- An unset `NODE_HOST` is treated as `''` and therefore refused.
