---
source: tests/integration/journeys/quiet-for-three-years.test.ts
generated_at: 2026-12-19T12:35:43.240693+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/quiet-for-three-years.test.ts

## Purpose
An integration "journey" test for the staged handling of inactive accounts. When nobody signs in for years, the shop minimises, then warns, then deactivates, then deletes. Each stage can be reversed by signing in, except the last. The test checks that this chain works across modules (addresses, orders, wishlist, users, signup). Each stage's own rule is tested elsewhere.

## Key elements
- **Single test `lets go in stages, with a way back until the last`**: runs the whole timeline against a frozen clock.
- **Setup**: creates a product, an admin, and three shoppers (`minimisedThenBack`, `silent`, `warnedThenBack`). Each shopper adds the product to their wishlist and places an order.
- **`staffNow()`**: a local helper that logs the admin in again after each clock jump, because every account ages with the clock and sessions expire after a day.
- **`DAY_MS`**: milliseconds in a day, used with `advanceDate`.
- **`NOTHING`**: the baseline result of `reap:inactive-accounts` (all counts zero). Each stage spreads it and overrides one count.
- **Environment**: `NODE_INACTIVE_ACCOUNT_DAYS` is set to `'1460'`. The file's comment says the default of 0 turns deletion off and that minimising starts at 1095 days.

Timeline asserted:
1. +1096 days: 3 accounts minimised, and no warning mail yet. One shopper then signs in. Their address book is empty, while their order and wishlist item are kept.
2. +365 days: 2 accounts warned. The shopper who came back gets no warning.
3. One warned shopper signs in. After +31 days, 1 account is soft-deleted. The silent shopper's login returns 401, and the other two can still log in.
4. After another +31 days, 1 account is hard-deleted. Staff search finds nothing for that email, and the address can sign up again (201).

## Relationships
- `tests/support/http.ts`: provides `api`, `authenticateAs` and `loginBearer` for requests and sign-ins.
- `tests/support/clock.ts`: `freezeDate` and `advanceDate` drive the timeline. `afterEach` restores real timers.
- `tests/support/drain.ts`: `runJob('reap:inactive-accounts')` runs the reaper. `drain()` flushes queued work, such as warning mails, before the assertions.
- `tests/support/journey-mail.ts`: `useOutboxMail` and `mailsTo` check mails of the type `account.inactivity-warning`.
- `tests/support/journey-orders.ts`: `newShopper` and `placeOrder` create the shoppers and their orders.
- `tests/support/body-of.ts`: `bodyOf` parses responses against the Zod response schemas.
- `tests/support/environment.ts`: `setEnvironment` sets the inactivity threshold.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the database lifecycle.
- `tests/support/contract.ts`: imported for its side effects (`@tests/contract`).
- Factories: `createProduct` (products), `seedStartingRates` (tax-rules, run in `beforeEach`) and `PLAIN_PASSWORD` (users).

## Notes
- The clock only moves forward, so each jump must be followed by a fresh sign-in for any account meant to stay active.
- The shop's staff are not swept while they keep working, which is why `staffNow()` runs before every reaper job.
- Warning mails are delivered through the outbox, so assertions must follow `drain()`.
