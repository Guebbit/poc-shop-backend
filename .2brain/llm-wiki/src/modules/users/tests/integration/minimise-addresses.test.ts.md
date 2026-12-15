---
source: src/modules/users/tests/integration/minimise-addresses.test.ts
source_sha256: 5ee8fadda381bbb967c59d6921b9ecef6e142cd7ba17dfda8f48cf5986952ae7
context_sha256: fc87dec9f4d2397395ef78b3dc15bad83a15fbf20b1d0b9f212e4b87930a0afc
generated_at: 2026-12-14T14:44:44.222536+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/minimise-addresses.test.ts

## Purpose
Integration test for how inactivity minimisation affects an account's address book. A quiet (inactive) account has its address book dropped, while an active account's book is left untouched. It is the address-related half of the minimisation tests. The account half lives in `src/modules/users/tests/integration/minimise.test.ts`. The file is tagged `// requires-module: addresses` and is meant to be removed along with the shop modules.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `LONG_AGO`: a fixed date (2020-01-01) well before the cutoff used in the tests.
- `daysAgo(days)`: returns the moment `days` days before now. Used to build the cutoff.
- `addressesOf(userId)`: lists a user's saved addresses via `addressService.list(...)` and returns the `addresses` array.
- `customerWithBook(name, inactive)`: creates a `customer` user with `createUser` and gives them an address with `giveAddress`. If `inactive` is set, it backdates `createdAt` to `LONG_AGO` with a direct `userModel.updateOne`.
- Test suite `inactivity minimisation and the address book`, with two cases:
  - Quiet account: `accountUserService.minimiseInactiveBefore(daysAgo(30))` returns `{ minimised: 1, failed: 0 }`, and the user's address list is empty.
  - Active account: the same call returns `{ minimised: 0, failed: 0 }`, and the user still has one address.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`.
- `@kernel/registry` (`src/kernel/registry.ts`): `registerModules` registers the account, users and addresses modules before each test.
- `@kernel/events` (`src/kernel/events.ts`): `resetDomainEvents` runs after each test to clear event state.
- `src/modules/account/module.ts`, `src/modules/users/module.ts`, `src/modules/addresses/module.ts`: the three modules registered in `beforeEach`.
- `src/modules/users/friends/account.ts`: provides `accountUserService`, whose `minimiseInactiveBefore` is the code under test.
- `src/modules/addresses/index.ts`: exports `addressService`, used to read the address book.
- `src/modules/addresses/service.ts`: the address service implementation behind `addressService`.
- `src/modules/addresses/tests/factories.ts`: provides `giveAddress`.
- `src/modules/users/tests/factories.ts`: provides `createUser`.
- `src/modules/users/model.ts`: provides `userModel`, used to backdate `createdAt`.

## Notes
- `createdAt` is immutable, so the backdating update passes `timestamps: false` and `overwriteImmutable: true`.
- The tests never call the addresses module directly to drop the book. They check the result of minimisation by listing addresses through `addressService`, which works because `addressesModule` is registered alongside the others.
- The cutoff is 30 days ago. The inactive user is backdated to 2020 and the active user keeps its creation time, which is recent.
