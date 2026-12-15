---
source: src/modules/users/tests/unit/factories.test.ts
source_sha256: 80b590a8c5f45b542086a99279c9c7e0e85e038984f80c3dce75a82e40cb7bc6
context_sha256: 94ab3dbf98373083fcb92c99f511e659285fb1fc97c0c3c6367206de56a600d0
generated_at: 2026-12-14T14:47:48.767256+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/factories.test.ts

## Purpose
Unit tests for the user fixture builder `makeUser` and for the shared password constants used across user-related tests. It guards the fixture contract (plaintext password, omitted defaults, override handling) and checks that each password constant still plays its intended role against the real signup password policy.

## Key elements
- **`describe('makeUser')`**: verifies that `makeUser`:
  - builds a user with an `ObjectId` `_id` and default `username` (`testuser`) and `email` (`user@example.com`);
  - stores `PLAIN_PASSWORD` as plaintext, leaving hashing to the model's pre-save hook;
  - lets overrides replace any default;
  - omits unspecified fields (`role`, `verifiedAt`, `deletedAt`) so schema defaults apply;
  - keeps an explicit `active: false` rather than stripping it as falsy;
  - converts a `deletedAt` ISO string to a `Date`;
  - uses a given `id` as `_id` and derives `createdAt` from the ObjectId's timestamp.
- **`describe('the password vocabulary')`**: verifies that:
  - `PLAIN_PASSWORD`, `REPLACEMENT_PASSWORD`, `MINIMAL_PASSWORD` and `PASSPHRASE_PASSWORD` are accepted by the policy;
  - `WEAK_PASSWORD` is rejected;
  - `MINIMAL_PASSWORD` has length exactly `signupBodyPasswordMin`;
  - all five constants are distinct.
- **`satisfiesPolicy`**: helper that runs a string through `SignupBody.shape.password.safeParse` and returns whether it passed.
- **`HEX`**: fixed valid ObjectId string used for the `id` test.

## Relationships
- `src/modules/users/factories.ts`: supplies `makeUser` and `PLAIN_PASSWORD`, the subjects under test.
- `src/modules/users/tests/factories.ts`: supplies `PASSPHRASE_PASSWORD`, `MINIMAL_PASSWORD`, `REPLACEMENT_PASSWORD` and `WEAK_PASSWORD`, which are checked here.

## Notes
- `PLAIN_PASSWORD` must stay plaintext. A pre-hashed value would be hashed again by the model hook, so login tests would fail in a way that looks like a login bug.
- The password policy is checked through the real `SignupBody` schema (and `signupBodyPasswordMin`) imported from `@api/schemas.zod`, not a copy of it.
- The vocabulary tests exist so that a policy change fails with a message naming the constant that broke. Tests that sign up with these values would otherwise fail with generic 422s.
- A collision between constants would let "password changed" assertions pass against an unchanged password, hence the distinctness test.
