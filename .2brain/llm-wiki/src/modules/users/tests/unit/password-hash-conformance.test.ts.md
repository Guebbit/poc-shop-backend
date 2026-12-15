---
source: src/modules/users/tests/unit/password-hash-conformance.test.ts
generated_at: 2026-12-15T06:33:34.390018+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/password-hash-conformance.test.ts

## Purpose
A conformance test that runs a shared set of cases against this module's argon2id verifier (`verifyPassword` from `src/modules/users/password-hash.ts`). The header comment names the cases file as `src/modules/users/cases/password-hash.cases.yaml`. The PHP twin's password hashes must answer those same cases identically, so both implementations stay in agreement.

## Key elements
- `hashCase`: a zod schema extending `caseBase` with three fields: `password` (string), `stored` (the stored PHC string), and `expect` (boolean, whether they should verify).
- `describeCases('users/password-hash', hashCase, ...)`: registers the test suite. For each case it calls `verifyPassword(one.password, one.stored)` and asserts it resolves to `one.expect`.

## Relationships
- `src/modules/users/password-hash.ts`: provides `verifyPassword`, the function under test.
- `tests/support/cases.ts`: imported through the `@tests/cases` alias. It supplies `caseBase` (the base schema) and `describeCases` (the harness that runs the callback for each case).

## Notes
- The case callback is async. The harness awaits the returned promise, so the `resolves` assertion is returned, not left floating.
- The test only checks verification outcomes (true or false). It does not cover hash generation.
- The YAML case file is not imported here directly. It is presumably located by `describeCases` from the `'users/password-hash'` name, but this file doesn't show how.
