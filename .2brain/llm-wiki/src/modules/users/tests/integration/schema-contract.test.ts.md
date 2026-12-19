---
source: src/modules/users/tests/integration/schema-contract.test.ts
source_sha256: a862341607288435d81dd161af6c493c1c0c40cc0248cf22df1786b96a30f5a7
context_sha256: 25003176a4a5c3aa9c5a23131aa5e92c2acd6a6ce8f584f6f50d4627630c52ac
generated_at: 2026-12-19T12:24:21.350795+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/schema-contract.test.ts

## Purpose
Integration tests that pin the user Mongoose schema's declarations: credential hiding via `select: false`, password hashing, JSON serialisation shape, and the database-level unique index on `email`. They run against a real Mongo instance because these are Mongoose behaviours rather than application logic, so a mocked model would only assert the mock's own assumptions.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `hides the password from an ordinary read`: `userRepository.findById` returns a document whose `password` is not set (`toBeUndefined`).
- `exposes credentials only through the explicit selector`: `findByIdWithCredentials` returns `password` as a string.
- `hashes the password rather than storing it verbatim`: the stored password differs from `PLAIN_PASSWORD` and matches `/^\$argon2id\$/`.
- `serialises to id, never _id, __v or password`: `toJSON()` output has `id` equal to `String(_id)` and lacks `_id`, `__v` and `password`.
- `enforces email uniqueness at the database level`: creating a second user with the same email rejects with an error matching `/e11000|duplicate key/i`.

## Relationships
- `src/modules/users/repository.ts`: supplies `userRepository`, using `findById` and `findByIdWithCredentials`.
- `src/modules/users/tests/factories.ts`: supplies `createUser` (creates users with a given email) and `PLAIN_PASSWORD` (the raw password to compare against).
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`, imported via the `@tests/setup-test-db` alias.

## Notes
- Each test uses a distinct email address, which keeps the tests from colliding on the unique index.
- The uniqueness test is a fast-fail guard. The `authService.signup` check (`findOne` → 409) isn't atomic, so only the index can refuse a concurrent duplicate write. The race itself is exercised in `src/modules/account/tests/integration/auth-races.test.ts`. This test fails if a schema edit drops `unique`.
- The file covers the schema declarations only. Transforms are outside its scope.
