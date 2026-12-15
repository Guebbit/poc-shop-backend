---
source: src/modules/users/tests/integration/minimise.test.ts
source_sha256: be3bd7c414f7d2eda365af66788c6769331c52e6e13d1d855e58bb14fab3eab6
context_sha256: d42668030935d332b691e42fa50950ffc298be34a71167b8b91fb3147ab31900
generated_at: 2026-12-14T14:44:59.068708+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/minimise.test.ts

## Purpose
Integration test for inactivity minimisation using the real module wiring. It checks that an account quiet past a cutoff has every registered module's `minimise` hook run for it, keeps its login (email is retained), and is stamped with `inactivityMinimisedAt` so later runs skip it until it has been active and quiet again. The effects on the address book and orders are covered by the sibling files `minimise-addresses.test.ts` and `minimise-orders.test.ts`.

## Key elements
- `setupTestDb()` – sets up the test database for the suite.
- `LONG_AGO` / `daysAgo(days)` – date helpers for backdating accounts and building the cutoff.
- `makeInactive(id, extra)` – backdates `createdAt` via `userModel.updateOne` with `timestamps: false, overwriteImmutable: true`, optionally setting extra fields (e.g. `active: false`, `lastActiveAt`).
- `minimised` / `recorderModule` – a stand-in `AppModule` named `recorder` whose `personalData` `minimise` hook only records the user IDs it was called for.
- `isMinimised(userId)` – checks whether the account has an `inactivityMinimisedAt` field.
- `inactiveCustomer(name)` – creates a `customer` via `createUser` and backdates it.
- `describe('inactivity minimisation')` cases, all calling `accountUserService.minimiseInactiveBefore(daysAgo(30))` and asserting the `{ minimised, failed }` result:
  - hooks run and the login (email) is kept;
  - a banned account (`active: false`) is minimised too and not deleted;
  - a rerun is a no-op;
  - an active account is left untouched;
  - an account that returned and went quiet again is minimised a second time;
  - a failing hook yields `failed: 1` and no stamp, so the next run retries.

## Relationships
- `@kernel/registry` (`registerModules`, `AppModule`) – registers `accountModule`, `usersModule` and the recorder module before each test. The failing-hook test re-registers with a failing module plus `usersModule`.
- `@kernel/events` – `resetDomainEvents()` runs after each test.
- `src/modules/account/module.ts` and `src/modules/users/module.ts` – the real modules wired in.
- `src/modules/users/friends/account.ts` – supplies `accountUserService`, the code under test (`minimiseInactiveBefore`).
- `src/modules/users/model.ts` – `userModel` is used directly to backdate accounts and to check or set the minimised marker.
- `src/modules/users/tests/factories.ts` – `createUser` builds the test accounts. `userRepository` is imported from here and used with `findById` to confirm the email is retained. The file does not import `repository.ts` itself.
- `tests/support/setup-test-db.ts` – provides `setupTestDb`.

## Notes
- `createdAt` is immutable, so backdating must use `overwriteImmutable: true` together with `timestamps: false`.
- The "came back and went quiet again" test sets `lastActiveAt` about 100 days ago and `inactivityMinimisedAt` 200 days ago. This makes the account look quiet again after its earlier minimising. The expected hook-call order is `[user.id, user.id]`.
- The `minimised` array is cleared in `beforeEach`.
