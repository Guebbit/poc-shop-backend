---
source: src/modules/users/tests/unit/password-hash-conformance.test.ts
generated_at: 2026-12-14T14:47:59.823910+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/password-hash-conformance.test.ts

## Purpose
Conformance test that runs a shared set of cases against this module's argon2id verifier. The file's header comment says the PHP twin's password hashes must answer the same cases identically, so this keeps the two implementations in agreement.

## Key elements
- `hashCase`: a zod schema extending `caseBase` with `password` (string), `stored` (string, the PHC hash string) and `expect` (boolean, whether verification should succeed).
- `describeCases('users/password-hash', hashCase, ...)`: registers the suite under the name `users/password-hash`. For each case it asserts that `verifyPassword(one.password, one.stored)` resolves to `one.expect`.

## Relationships
- `src/modules/users/password-hash.ts`: provides `verifyPassword`, the function under test.
- `tests/support/cases.ts`: supplies `caseBase` and `describeCases` through the `@tests/cases` alias. It is the case-loading and test-registration harness.

## Notes
- The per-case callback returns a promise (`expect(...).resolves.toBe(...)`), and the harness awaits it.
- The file does not define the cases. The header comment names a `password-hash.cases.yaml` file under the users module's `cases/` directory as their source, shared with the PHP implementation.
