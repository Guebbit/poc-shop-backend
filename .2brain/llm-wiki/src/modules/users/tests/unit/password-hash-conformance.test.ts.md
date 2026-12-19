---
source: src/modules/users/tests/unit/password-hash-conformance.test.ts
source_sha256: fd3520a3b6af2c8ed8f6493b8fc18900cf9dc41d10c215f2d574701868eb06c0
context_sha256: bde06aa6542cb20a52678efc1c99cf2d49d999380172d0c6ddb46fca1f4c2876
generated_at: 2026-12-19T12:24:28.745057+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/password-hash-conformance.test.ts

## Purpose
Conformance test that runs a shared list of cases against this module's argon2id verifier (`verifyPassword` from `src/modules/users/password-hash.ts`). According to the file's header comment, the same cases must be answered identically by the PHP twin's password hashes, so this test keeps the two implementations in agreement.

## Key elements
- `hashCase`: a zod schema that extends `caseBase` with three fields: `password` (string), `stored` (string, the stored PHC hash string) and `expect` (boolean, whether the password should verify).
- `describeCases('users/password-hash', hashCase, ...)`: registers the test suite. For each case, the callback calls `verifyPassword(one.password, one.stored)` and asserts that the promise resolves to `one.expect`.

## Relationships
- `src/modules/users/password-hash.ts`: provides `verifyPassword`, the function under test.
- `tests/support/cases.ts`: imported as `@tests/cases`. It provides `caseBase` and `describeCases`, which load and validate the cases and register them as tests.

## Notes
- The cases are async. The comment in the file says the harness awaits the promise the callback returns, so the callback returns the `expect(...).resolves` assertion instead of awaiting it.
- The file doesn't define the case data itself. The header comment says the cases are shared with the PHP twin, so changes to them affect both implementations.
