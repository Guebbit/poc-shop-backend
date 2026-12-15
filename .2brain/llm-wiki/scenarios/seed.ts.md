---
source: scenarios/seed.ts
source_sha256: 25e67aa4ef62f017ec77be705c96a518bb690c1df305abfe1937bdc21a78188e
context_sha256: 05c7907fdac7a07d08d399ed313a7a2a848fe38a6c03b77e3f1006cab9df3a5e
generated_at: 2026-12-14T10:07:34.674978+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/seed.ts

## Purpose
The seeding primitive that every scenario module writes fixtures through. It defines a minimal repository shape and two "insert if absent" helpers, and knows nothing about any particular domain.

## Key elements
- `SeedOutcome` — `'created' | 'skipped'`; whether a fixture was written or already present. The runner counts these.
- `SeedRepository<TFixture>` — structural interface with `findById(id)` and `create(data: TFixture)`. It is generic over the fixture so the fixture is type-checked against the repository that stores it, with no `as never` cast.
- `OwnedSeedRepository<TFixture>` — the same idea for collections addressed by owner: `findByUserId(userId)` and `create(data)`.
- `insertIfAbsent(repository, fixture)` — for fixtures with a pinned `_id: Types.ObjectId`. Looks the row up by `_id.toString()` and creates it only if missing.
- `insertIfAbsentForOwner(repository, fixture)` — for fixtures keyed by `userId: Types.ObjectId` (carts, wishlists, address books, which have no pinned `_id`). Looks up by `userId.toString()`.
- `insertIfAbsentBy` (private) — shared implementation. It calls `present()`, returns `'skipped'` if a row exists, and otherwise calls `repository.create(fixture)` and returns `'created'`.

## Relationships
- Imports only the `Types` type from `mongoose`.
- The module doc says every scenario module writes fixtures through this file. The listed neighbors (`scenarios/addresses.ts`, `scenarios/products.ts`, `scenarios/users.ts`, `scenarios/wishlist.ts`, `scenarios/notes.ts`, `scenarios/locales.ts`, `scenarios/webhooks.ts`, `scenarios/module-fixtures.ts`, `scenarios/blank.ts`, `scenarios/furnished.scenario.ts`, `scenarios/index.ts`) sit next to it in the dependency graph. The seed file itself shows no import or call from any of them.
- `tests/unit/scenarios/seed.test.ts` is the unit test for these helpers.

## Notes
- Writes go through `create()`, not `updateOne(..., { upsert: true })`, so pre-save hooks still run. The password hash is the example given, and a raw driver write would skip it.
- An existing row is skipped, never rewritten. Re-running does not repair a database seeded from older fixtures, which is why the functions are named "insert" rather than "upsert".
- The `find*` methods only need to return a `PromiseLike`. The result is wrapped in `Promise.resolve`, and any truthy result counts as present.
