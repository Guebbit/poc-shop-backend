---
source: tests/unit/infrastructure/persistence/create-repository.test.ts
source_sha256: b250bd6d101ebb93b7497291ab3c1e1ad36bbfc3017d9a8a59a78a55758608d0
context_sha256: b7f58ac64f93db7cdd6c8a7909bb8e563739b8acecf5749d5e70fe9234b87c8c
generated_at: 2026-12-14T16:28:29.097835+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/create-repository.test.ts

## Purpose
Unit tests for `createRepository(...).buildWhere`, the compiler that turns a caller's filter bag plus a `SearchSpec` into a Mongo query. It also covers the exported helpers `withScope`, `UNSCOPED`, `isObjectIdString` and `toStoredId`. The tests need no database: the Mongoose model is a stub that is never called.

## Key elements
- `stubModel`: an empty `asStub<Model<FixtureDocument>>({})`. The repository is given it but never queries it.
- `identityTransform`: a transform that returns the item unchanged.
- `buildWhereFor(searchable)`: builds a repository from a `SearchSpec` and returns its `buildWhere`.
- `describe` blocks per spec kind:
  - `objectIds`: coerces to `Types.ObjectId`, trims, and omits absent, empty or blank values. An array becomes `$in` with blank elements dropped, and an empty array means no filter. Malformed ids throw, including inside arrays. Each declared key is coerced independently.
  - `exact`: matches the trimmed value verbatim.
  - `booleans`: an explicit `false` is a filter. Only literal booleans count, so the string `'false'` is ignored.
  - `regex`: a case-insensitive pattern with escaped special characters.
  - `arrayRegex`: the escaped pattern wrapped in `$elemMatch`.
  - `text`: an `$or` across the declared fields. It is omitted when the text is blank or when no fields are declared.
  - `ranges`: `$gte`/`$lte` from numeric strings, with one-sided bounds allowed. Non-numeric bounds are dropped rather than sent as `NaN`.
  - `dateRanges`: ISO strings become `Date` bounds. Unparseable bounds are dropped.
  - Composition: several kinds in one spec set their paths independently.
- `withScope`: combines filter and scope as `$and` when both are non-empty, so two `$or`s do not overwrite each other. Returns the other half alone if one is empty.
- `search()` scope: checks that the scope argument is required. The check is a `@ts-expect-error`, so the compile error is the assertion. It also checks that `UNSCOPED` is frozen.
- `isObjectIdString`: accepts only 24-hex strings, in either case. It rejects 12-character strings, non-strings (including objects that print as an id), and wrong-length input.
- `toStoredId`: lower-cases a 24-hex id and returns anything else unchanged.

## Relationships
- `src/infrastructure/persistence/create-repository.ts`: the module under test. It supplies `createRepository`, `isObjectIdString`, `toStoredId`, `UNSCOPED`, `withScope` and the `SearchSpec` and `Wire` types.
- `tests/support/stub.ts`: supplies `asStub`, imported as `@tests/stub`, which builds the typed stub model.

## Notes
- The `search() scope` test relies on `tsc` type-checking the test files. Its runtime assertion is only `toBeDefined()`.
- The boolean test comment says the type check is deliberately stricter than `isPresent`, so values must be decoded before they reach `buildWhere`.
- `buildWhere` is pure. The stub model means a test that unexpectedly touched the model would fail.
