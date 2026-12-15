---
source: jest.config.zammad.js
source_sha256: 42a0d688f5c4c117c4223a1f42ff2061a80cc5835a61340d64578c4414f144d7
context_sha256: 8ea95f727d77948c02c8d90cb96666bb2427991c9f00ea2f2fd7d93634df776d
generated_at: 2026-12-14T09:57:48.849756+00:00
model: claude-code:claude-sonnet-5-5
---

# jest.config.zammad.js

## Purpose
Jest configuration for the real-Zammad contract/journey suites, run with `npm run test:zammad`. It derives from `jest.config.js` but overrides the settings that are wrong for tests that talk to a live Zammad instance (timeouts, ordering, concurrency, test selection).

## Key elements
- **Exported config object** (`module.exports`) built by copying selected fields from the base config: `preset`, `moduleNameMapper`, `transform`, `transformIgnorePatterns`, `cacheDirectory`, `testEnvironment`, `globalSetup`, `globalTeardown`, `setupFiles`, `setupFilesAfterEnv`.
- **`roots` / `testMatch`**: restricted to `src/modules/zammad/tests/real-zammad`, matching `**/tests/real-zammad/**/*.test.ts`.
- **`testSequencer`**: `<rootDir>/jest.sequencer.zammad.js`. It runs files in a fixed order with the destructive case last. The retention case deletes everything older than its shifted clock.
- **`maxWorkers: 1`**: the cases share one Zammad and its ticket numbers.
- **`testTimeout: 60_000`**: a real Zammad's first ticket create can take seconds. Cases that wait on Zammad's 10-minute Data Privacy scheduler set their own timeout.

## Relationships
- **`jest.config.js`**: the base config, loaded with `require`. Its shared in-memory mongod (`globalSetup`/`globalTeardown`) and environment setup files are reused, so the journeys boot the app and module as under `npm test`. `jest.config.js` ignores `real-zammad`, so `npm test` needs no Zammad container.

## Notes
- Fields are copied one by one rather than spread, so any new base-config option must be added here explicitly to take effect.
- Needs a booted Zammad and three env vars: `NODE_TEST_ZAMMAD_URL`, `NODE_TEST_ZAMMAD_TOKEN` (integration user, with `ticket.agent` and `admin.data_privacy`) and `NODE_TEST_ZAMMAD_ADMIN_TOKEN` (an Admin's, for field setup). See `src/modules/zammad/tests/real-zammad/support.ts`.
- An unset variable fails the suite rather than skipping it, because a skipped contract suite reads as a green one.
- The header says the reasoning mirrors `jest.config.broker.js`.
