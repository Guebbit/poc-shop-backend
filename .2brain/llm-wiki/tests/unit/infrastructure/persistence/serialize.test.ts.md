---
source: tests/unit/infrastructure/persistence/serialize.test.ts
source_sha256: b984abf6e612c42f58038dc305fac75cb755f51b6cc50761ac99f06ee15ae1cd
context_sha256: e8d0ffa6842d1226851cc21f32ccc87f304d00018a3a045d5530a1c6618e68be
generated_at: 2026-12-14T16:29:11.452649+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/serialize.test.ts

## Purpose
Unit tests for `applySerialization` from `@infrastructure/persistence/serialize`. They cover how value types (dates and ObjectIds) are handled at the two boundaries: the `toJSON` door, which gives presenters text, and the lean door, which keeps real `Date` objects for readers. Universal key guarantees are explicitly left to a separate property test.

## Key elements
- `buildSchema()` — builds a Mongoose schema with `happenedAt`, `owner`, `releaseDate`, a `nested` sub-record and an `entries` array (each holding a date and an id). It calls `applySerialization(schema, { after })` and returns `{ schema, transform }`. The `after` hook turns `releaseDate` into a `YYYY-MM-DD` string if it is still a `Date`.
- `AT` — the fixed date `2026-11-17T10:20:30.000Z` used in every fixture.
- `OWNER` — the fixed ObjectId `64b7f0c2a1b2c3d4e5f60718` used in every fixture.
- `toJSON door` tests:
  - Dates and ids become ISO and hex strings at the top level, in the nested object, and inside the array.
  - The `after` step still receives a real `Date`, so `releaseDate` serializes as `'2026-11-17'`.
- `lean door` test: calling the returned `transform` on a plain row keeps `happenedAt` as a `Date` instance and `nested` equal to `{ at: AT }`.

## Relationships
- Tests only `src/infrastructure/persistence/serialize.ts`, through its `applySerialization` export. It uses both the schema-side `toJSON` hook and the returned lean `transform` function.

## Notes
- Each `toJSON` test registers its model under a distinct name (`SerializeProbe`, `SerializeProbeShopDay`) to avoid Mongoose model-name collisions.
- No database connection is used. Documents are instantiated and serialized in memory.
