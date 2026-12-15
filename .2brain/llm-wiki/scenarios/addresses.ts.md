---
source: scenarios/addresses.ts
source_sha256: d20771e4e388ca4b6caac9140482aca52fdebc9c47e7ee642460e2380af6d678
context_sha256: 5b5b3caba5cfdbd622019d5159b7d1998e1d5153358b3360ae9e290fa1b42561
generated_at: 2026-12-14T10:03:13.335708+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/addresses.ts

## Purpose
Defines the address-book slice of the demo dataset and the seed routine that inserts it. It gives the admin two entries (so "exactly one default" is observable), the ordinary customer one, and the second-user persona one. The ordinary customer's entry is the one that orders placed by the flow runner freeze a copy of as `shippingAddress`/`billingAddress`. That lets "an order remembers where it was sent" be checked against a book that can still change.

## Key elements
- `addressBookFixtures` (module-private): three `makeAddressBook(...)` fixtures.
  - `SEED_ADMIN_ID`: `home` (Modena, default) and `office` (Bologna, non-default, the target for a "set as default" demo).
  - `SEED_USER_ID`: one entry, `casa` (Napoli, default), with `phone` deliberately omitted to show an absent optional field.
  - `SEED_SECOND_USER_ID`: one entry, `home` (Parma, default).
- `seedAddressBooksCollection()` (module-private): runs `insertIfAbsentForOwner(addressBookRepository, book)` for every fixture via `Promise.all` and returns `Promise<SeedOutcome[]>`.
- `moduleFixture` (exported): `{ seed: seedAddressBooksCollection }`, this module's entry in the `shop` fixture table.

## Relationships
- `scenarios/accounts.ts`: supplies `SEED_ADMIN_ID`, `SEED_USER_ID` and `SEED_SECOND_USER_ID`, which become each book's `userId`.
- `scenarios/seed.ts`: supplies `insertIfAbsentForOwner` and the `SeedOutcome` type used for idempotent insertion.
- `src/modules/addresses/factories.ts`: supplies `makeAddressBook`, which builds the fixtures.
- `src/modules/addresses/repository.ts`: supplies `addressBookRepository`, the insertion target.
- Consumers (per comments, not imports): `moduleFixture` is collected into `moduleFixtures` (`./module-fixtures`) and run by the furnished seed, which is also behind `shop`.

## Notes
- Books have no pinned `_id`, because `insertIfAbsentForOwner` keys on `userId`, which is the unique column. Each entry's `id` is minted fresh with `new Types.ObjectId().toHexString()`, since the contract requires one but nothing looks entries up by value.
- Staff personas deliberately have no address book. The second-user persona exists as the buyer for two-shopper journeys.
- Orders restate a copy of an address rather than referencing the live entry, so the snapshot can differ from the book.
- `moduleFixture` is picked up by `npm run regenerate` into `scenarios/module-fixtures.ts`. Deleting this file removes the entry.
