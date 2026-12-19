---
source: scenarios/seed.ts
source_sha256: 25e67aa4ef62f017ec77be705c96a518bb690c1df305abfe1937bdc21a78188e
context_sha256: 49b30b267f4d348115eaecc3c11233bf821ee879f4fa994572fe461e061b40c4
generated_at: 2026-12-19T10:35:38.378026+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/seed.ts

## Purpose
The domain-agnostic seeding primitive that every scenario module writes fixtures through. It defines a minimal structural repository shape and two "insert if absent" helpers, so seeding stays idempotent without this file knowing about any particular domain.

## Key elements
- `SeedOutcome`: `'created' | 'skipped'`. It reports whether a fixture was written or already present, and the runner counts these values.
- `SeedRepository<TFixture>`: the repository slice that seeding needs. It has `findById(id)` and `create(data: TFixture)`.
- `OwnedSeedRepository<TFixture>`: the same slice for collections addressed by owner. It has `findByUserId(userId)` and `create(data)`.
- `insertIfAbsent(repository, fixture)`: looks the fixture up by its pinned `_id` (`fixture._id.toString()`) and calls `create` only if nothing is found. The fixture type must have `_id: Types.ObjectId`.
- `insertIfAbsentForOwner(repository, fixture)`: does the same, but looks the fixture up by `userId`. It is meant for carts, wishlists and address books, which have no pinned `_id`.
- `insertIfAbsentBy` (not exported): the shared implementation. It resolves `present()`, returns `'skipped'` if a row exists, and otherwise calls `repository.create(fixture)` and returns `'created'`.

## Relationships
The neighbor files are not visible in this file's content. The only things it states are:
- Its doc comments say that "every scenario module" writes fixtures through it. The neighboring scenario files (`addresses.ts`, `products.ts`, `users.ts`, `wishlist.ts` and so on) are therefore likely consumers, and `index.ts` is the likely runner that counts `SeedOutcome`.
- The "owner" variant matches ownership-keyed collections such as the address and wishlist fixtures.
- `tests/unit/scenarios/seed.test.ts` is the related unit test.
- Its only import is `Types` from `mongoose`, used as a type.

## Notes
- It never updates. An existing row is skipped, not rewritten, so re-running does not repair a database seeded from older fixtures. This is why the helpers are named "insert", not "upsert".
- It uses `create()`/`save()` instead of `updateOne(..., { upsert: true })` so pre-save hooks still run. The main example is password hashing, which a raw driver write would skip.
- The repository interfaces are generic over the fixture type. This replaces an earlier `create: (data: never)` signature that needed an `as never` cast. The fixture is now type-checked against the repository that stores it.
- Lookups return `PromiseLike<unknown>`, and any truthy result counts as "present".
