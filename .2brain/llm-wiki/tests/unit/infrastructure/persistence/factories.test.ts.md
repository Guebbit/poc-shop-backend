---
source: tests/unit/infrastructure/persistence/factories.test.ts
source_sha256: eab6e99ded4282b3c96260c3a4b3faa749886067d7efd305a2acf2e329cfdc0b
context_sha256: af7b620eead17720a4383c45cd4c28116a84877903af4e2c14754dc88422310b
generated_at: 2026-12-14T16:28:34.801812+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/factories.test.ts

## Purpose
Unit tests for the three shared helpers (`toObjectId`, `toDate`, `identityOf`) that each module's `factories.ts` is built from. They pin down how a seeded record's fields are interpreted when left out. Each helper has a failure that would otherwise go unnoticed.

## Key elements
- **`HEX`**: a fixed valid ObjectId string (`65dc8a99604c307b702b5ccc`) used as the test id.
- **`describe('toObjectId')`**:
  - A hex string becomes a real `Types.ObjectId` with the same value. A plain string would match nothing in an aggregation `$match`.
  - Called with no argument, it mints a fresh id, and two calls give different ids.
  - A malformed id throws rather than being replaced with a random one.
- **`describe('toDate')`**:
  - An ISO string is parsed into a `Date`.
  - A `Date` passes through as an equal `Date`.
  - `undefined` stays `undefined`, so `stripUndefined` can drop it. `new Date(undefined)` would be an Invalid Date.
- **`describe('identityOf')`**:
  - Uses the given `id` as `_id`.
  - `createdAt` defaults to the id's embedded timestamp (`getTimestamp()`).
  - An explicit `createdAt` wins over the derived one.
  - `updatedAt` defaults to `createdAt`, including an explicit `createdAt`, so an untouched record doesn't look modified.
  - When both timestamps are given, both are used.
  - `identityOf({})` still returns a complete identity: an `ObjectId` `_id`, a `Date` `createdAt`, and `updatedAt` equal to `createdAt`.

## Relationships
Imports `toDate`, `toObjectId` and `identityOf` from `@infrastructure/persistence/factories` (`src/infrastructure/persistence/factories.ts`), the only module under test. It also uses `Types` from `mongoose` to check results are real `ObjectId` instances.

## Notes
- The tests state the intent behind each default in comments. The seed-file convention is ISO strings, and `updatedAt` deliberately does not default to `new Date()`, since every "recently changed" view would then list the whole dataset.
- The `toObjectId` test comments reference `orderService.callerScope` as guarding the same string-vs-ObjectId failure from the other end.
