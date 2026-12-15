---
source: tests/integration/journeys/quiet-for-three-years.test.ts
source_sha256: e02cb8b4741a09da787fb5e0dd1a5b0f8a6d48f13912af7bb7acf80dc3612e9e
context_sha256: 4f7e144f4385be17c7853d6340d87bc9ec79041b2f94d33db47852238dc61fe6
generated_at: 2026-12-14T15:40:50.515054+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/quiet-for-three-years.test.ts

## Purpose
An end-to-end integration "journey" test for inactive-account handling. It moves a frozen clock forward over several years and checks that the shop lets go of dormant accounts in stages (minimise, warn, soft-delete, hard-delete). Each stage has a way back until the last. Staff accounts are never swept while they keep signing in. It checks the chain across modules (addresses, orders, wishlist, users, signup). Each stage's own rule is tested elsewhere.

## Key elements
- `it('lets go in stages, with a way back until the last')`: the single test. It seeds one product, an admin, and three shoppers (`minimisedThenBack`, `silent`, `warnedThenBack`). Each shopper adds the product to their wishlist and places an order. It then steps the clock and runs the `reap:inactive-accounts` job.
- `beforeEach`: switches mail to the outbox and sets `NODE_INACTIVE_ACCOUNT_DAYS` to `'1460'`. The default of 0 disables deletion, and minimising starts at 1095 days.
- `afterEach`: restores real timers with `jest.useRealTimers()`.
- `DAY_MS`: one day in milliseconds, used for clock jumps.
- `NOTHING`: a zeroed result (`minimised`, `warned`, `softDeleted`, `hardDeleted`). Each stage's expectation spreads it and overrides one counter.
- `staffNow()`: a local helper that logs the admin in again after each clock jump, since every account ages with the clock.

## Relationships
- `@tests/setup-test-db`: `setupTestDb()` provides the database.
- `@tests/contract`: imported for its side effects.
- `@tests/http`: supplies `api`, `authenticateAs` and `loginBearer` for requests and sign-ins.
- `@tests/clock`: `freezeDate` and `advanceDate` drive the timeline.
- `@tests/drain`: `runJob` runs `reap:inactive-accounts`. `drain` flushes queued work such as warning mail.
- `@tests/journey-mail`: `useOutboxMail` and `mailsTo` check for warning mails sent to the shoppers.
- `@tests/journey-orders`: `newShopper` and `placeOrder` create the shoppers and their orders.
- `@tests/environment`: `setEnvironment` sets the retention threshold.
- `@tests/body-of`: `bodyOf` parses responses (addresses, orders, wishlist, user search) against response schemas.
- `@modules/users/tests/factories`: `PLAIN_PASSWORD`, used for the 401 login check and re-signup.
- `@modules/products/tests/factories`: `createProduct` seeds the product.

## Notes
- Timeline: +1096 days gives 3 minimised and no warning. +365 days gives 2 warned. +31 days gives 1 soft-deleted. Another +31 days gives 1 hard-deleted. The soft-deleted `silent` user gets a 401 on login, and after hard deletion staff search finds nothing and the same email can sign up again (201).
- After minimising, the returning shopper's addresses are empty, but their orders and wishlist are kept.
- The clock only moves forward. Sessions expire after a day, so staff and any account meant to stay active must sign in again after each jump.
- The shoppers who sign in again (`minimisedThenBack`, `warnedThenBack`) are not soft-deleted.
