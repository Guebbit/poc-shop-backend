---
source: src/modules/users/tests/integration/schema-contract.test.ts
source_sha256: a862341607288435d81dd161af6c493c1c0c40cc0248cf22df1786b96a30f5a7
context_sha256: 25003176a4a5c3aa9c5a23131aa5e92c2acd6a6ce8f584f6f50d4627630c52ac
<<<<<<< HEAD
generated_at: 2026-12-14T14:46:10.691677+00:00
=======
generated_at: 2026-12-19T06:25:15.594152+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/schema-contract.test.ts

## Purpose
<<<<<<< HEAD
Integration test that pins the user Mongoose schema's declarations (defaults, `required`, `select: false` on credentials, `unique` on email, JSON serialisation) against a real MongoDB. It runs against a real database because these behaviours belong to Mongoose itself, and a mocked model would only assert the mock's opinion.

## Key elements
- `setupTestDb()` — called at module level to provision the test database for the suite.
- `describe('user schema')` with five cases:
  - **Hides password on ordinary read** — `userRepository.findById` returns a document whose `password` is not set (asserted with `toBeUndefined`, reflecting `select: false`).
  - **Credentials only via explicit selector** — `userRepository.findByIdWithCredentials` returns `password` as a string.
  - **Password is hashed** — stored value differs from `PLAIN_PASSWORD` and matches `/^\$argon2id\$/`.
  - **Serialisation** — `toJSON()` yields `id` (equal to `String(_id)`) and omits `_id`, `__v` and `password`.
  - **Email uniqueness at DB level** — creating a second user with the same email rejects with an error matching `/e11000|duplicate key/i`.

## Relationships
- `src/modules/users/repository.ts` — supplies `userRepository`, using `findById` and `findByIdWithCredentials` to check which fields are returned.
- `src/modules/users/tests/factories.ts` — supplies `createUser` (creates users with a given email) and `PLAIN_PASSWORD` (the plaintext used for the hashing assertion).
- `tests/support/setup-test-db.ts` — supplies `setupTestDb`, which sets up the real Mongo test database.

## Notes
- The uniqueness test guards the database index that `authService.signup` depends on. Signup's `findOne` → 409 check isn't atomic, so concurrent signups can both pass it, and only the unique index can reject the second insert. This test fails quickly if a schema edit drops `unique`. A comment in the file says a separate auth-races integration test under the account module drives the race itself.
- Each test uses a distinct email address, which keeps the cases independent of one another.
- Imports mix relative paths (`../../repository`) and aliases (`@tests/…`, `@modules/…`).
=======
Integration tests that pin the user Mongoose schema's declarations: credential hiding (`select: false`), password hashing, JSON serialisation shape, and the database-level unique index on `email`. They run against a real Mongo instance because these are Mongoose behaviours, and a mocked model would only assert the mock's own idea of them.

## Key elements
- `setupTestDb()` is called at module level to set up the test database.
- **hides the password from an ordinary read**: `userRepository.findById` returns a document whose `password` is not set (asserted with `toBeUndefined`).
- **exposes credentials only through the explicit selector**: `findByIdWithCredentials` returns `password` as a string.
- **hashes the password**: the stored password is not `PLAIN_PASSWORD` and matches `/^\$argon2id\$/`.
- **serialises to id, never _id, __v or password**: `toJSON()` yields `id` equal to `String(_id)` and omits `_id`, `__v` and `password`.
- **enforces email uniqueness at the database level**: creating a second user with the same email rejects with an `e11000` / "duplicate key" error.

## Relationships
- `src/modules/users/repository.ts`: provides `userRepository`, with `findById` and `findByIdWithCredentials`. These are the read paths the credential-hiding tests exercise.
- `src/modules/users/tests/factories.ts`: provides `createUser` (each test passes a distinct email) and `PLAIN_PASSWORD`, used for the hashing comparison.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, imported as `@tests/setup-test-db`, which gives the suite its real Mongo connection.

## Notes
- The uniqueness test guards against a race in the application-level signup check. That check is a `findOne` followed by a 409, which is not atomic, so only the `unique` index can reject the second of two concurrent inserts. The test fails fast if a schema edit drops `unique`. The comment says a separate auth-races integration test drives the race itself.
- Each test uses a distinct email address, which keeps the tests independent of each other.
- The file covers schema declarations only. Transforms are tested elsewhere.
>>>>>>> core
