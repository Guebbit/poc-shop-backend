---
source: src/modules/users/tests/unit/password-hash-conformance.test.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:33:34.390018+00:00
=======
generated_at: 2026-12-19T06:25:22.357687+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/password-hash-conformance.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Conformance test that runs a shared set of password-hash cases against this module's argon2id verifier. The header comment says the PHP twin's password hashes must answer the same cases identically, so both implementations are checked against the same data. The header comment names `src/modules/users/cases/password-hash.cases.yaml` as the cases file. This test file itself defines no cases.

## Key elements
- `hashCase`: a zod schema that extends `caseBase` with three fields: `password` (string), `stored` (string, the stored PHC hash) and `expect` (boolean, whether they should verify).
- `describeCases('users/password-hash', hashCase, ...)`: registers the cases under the name `users/password-hash`. For each case it calls `verifyPassword(one.password, one.stored)` and asserts that the promise resolves to `one.expect`. The harness awaits the returned promise.

## Relationships
- `src/modules/users/password-hash.ts`: provides `verifyPassword`, the function under test.
- `tests/support/cases.ts`: provides `caseBase` and `describeCases`, imported through the `@tests/cases` alias. `describeCases` is the harness that drives the case loop.

## Notes
- A case passes whether `expect` is `true` or `false`, as long as `verifyPassword` resolves to that value.
>>>>>>> core
