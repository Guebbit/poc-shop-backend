---
source: src/modules/users/tests/integration/external-key-lookups.test.ts
source_sha256: f6363358944446f7b7de6ff50c72393ceef6299ef3e14640e7d741fdfcc77b8a
context_sha256: 34b280af39efe2638d8bbe4a0f41f0ec1a3207efc7e1d42406f0120e5d12bfe1
generated_at: 2026-12-14T14:44:03.049606+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/external-key-lookups.test.ts

## Purpose
Integration tests verifying that user lookups keyed by an outsider-supplied value (an email or a federated identity subject) reject a Mongo-style operator object (`{"$ne": null}`) where a string is expected, rather than matching every user. The sanitized filter reaches the string path as an object and the cast fails. In production Zod keeps such input out of the service; these tests ensure the lookups hold even if it did not.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `operatorAsString()`: returns `JSON.parse('{"$ne": null}') as string`, an operator object typed as a string.
- `CAST_FAILURE`: regex `/Cast to string failed/u`, the expected error for a rejected operator.
- `beforeEach`: creates a user (`real@example.com` / `real`) and links a Google OAuth account (`providerId: 'sub-1'`) to it.
- Tests in the `external-key lookups` suite:
  - An unsanitized `userRepository.findOne` with the operator is shown to match someone (non-null), which demonstrates the risk.
  - `findForLogin`, `findByEmail`, `emailTaken`, `emailOrPendingEmailTaken` and `findByOAuthIdentity` each reject the operator with the cast failure. They also still succeed for the real email or subject.
  - A banned (`active: false`) account is not returned by `findForLogin`, yet `userRepository.count` still finds it.

## Relationships
- `src/modules/users/friends/account.ts`: provides `accountUserService`, the lookups under test.
- `src/modules/users/repository.ts`: provides `userRepository`, used for `findOne`, `count` and `linkOAuthAccount`.
- `src/modules/users/tests/factories.ts`: provides `createUser` to seed users.
- `tests/support/setup-test-db.ts`: provides `setupTestDb` (imported via the `@tests/setup-test-db` alias).

## Notes
- The first test asserts the unsafe behaviour of the raw repository call. It documents why the sanitizing service lookups matter, and it is not a bug.
- The `'0'.repeat(24)` argument to `emailOrPendingEmailTaken` is a placeholder 24-character id.
- The banned-account test shows that `findForLogin` treats inactive users as absent: the filter is trusted and applied by the service.
