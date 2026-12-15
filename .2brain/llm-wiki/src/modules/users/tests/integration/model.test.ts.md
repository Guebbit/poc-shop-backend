---
source: src/modules/users/tests/integration/model.test.ts
source_sha256: 61855144444e560bee33e7ed0bb2ddff527a3fe91cbedef1727f5aab7409ea86
context_sha256: 134921a80baaafe8fc2d49767532dfb2687ffdb25e31279730c857aaf2255392
generated_at: 2026-12-14T14:45:06.620623+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/model.test.ts

## Purpose
Integration tests for the user Mongoose model and its serialization. They assert that credentials (password hash) never reach a response body, using two independent guards: `select: false` on the schema, and `applyUserTransform`'s allowlist at serialization time. The allowlist also covers `.lean()` results, which bypass `toJSON`. The file also covers case-insensitive email handling and the exact shape of the public `User` JSON.

## Key elements
- `setupTestDb()` — called at module level to prepare the test database.
- `expectNoCredentials(payload)` — stringifies a payload and asserts it contains neither `password` nor `$argon2`.
- `withCredentials()` — alias for `createUser()` with a default password, used as the seed for the credential-exposure cases.
- `describe('email is case-insensitive')` — checks that emails are stored lowercased, that `accountUserService.findForLogin` matches a differently-cased address, and that the unique index rejects a case-only duplicate.
- `describe('select: false ...')` — checks that `findById`, `findOne` and the lean `findAll` do not load `password`. The `*WithCredentials` finders (`findByIdWithCredentials`) still return it.
- `describe('applyUserTransform ...')` covers:
  - `toJSON()` strips credentials even from a document that holds them.
  - `_id` and `__v` are replaced by `id`.
  - `BASE_PROPERTIES` and `it.each` assert the exact key set for unverified and verified users. Verified users also expose `verifiedAt`.
  - `active` is independent of `deletedAt`, and defaults to `true`.
  - `deletedAt` is exposed on soft-deleted accounts as an ISO string, with credentials still stripped.
  - `userService.search` returns lean items mapped to a 24-hex `id` with no credentials.
  - `userService.getById` returns a document whose `toJSON()` matches the contract.

## Relationships
- `../../repository` (`userRepository`): the code under test for `findById`, `findOne`, `findAll` and `findByIdWithCredentials`.
- `@modules/users/services` (`userService`): `search` and `getById` are exercised for serialization of lean lists and single lookups.
- `../../friends/account` (`accountUserService`): `findForLogin` is used in the case-insensitive login test.
- `@modules/users/tests/factories` (`createUser`): seeds users with overrides such as `email`, `active`, `deletedAt` and `verifiedAt`.
- `@tests/setup-test-db`: provides the DB lifecycle via `setupTestDb()`.
- `@tests/stub` (`asStub`): used to type a search item as `{ id: string }`.

## Notes
- `role` is deliberately absent from the emitted keys. It is a membership fact owned by `@modules/access`, never a column on the user document, and `presentUser` takes the role as an explicit parameter.
- `locale` is public by design. It is part of the `User` contract, and the client displays it and writes it back.
- `verifiedAt` is informational only. A stored null is omitted from the wire, so unverified users do not emit it.
- `withCredentials` is just `createUser()`. The `findOne` test relies on the factory's default email being `user@example.com`.
- The "keeps active independent of deletedAt" test creates its four fixtures concurrently with `Promise.all`.
