---
source: tests/contract/password-set-paths.test.ts
source_sha256: ca1bc1fdc619dd6594c2d1178cdada596649acd821ce77a665fcf334c85d23eb
context_sha256: 33451c402aee9f1825086e80371004455575e6a348db41325dcfb93b99422d49
generated_at: 2026-12-19T12:30:54.399460+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/password-set-paths.test.ts

## Purpose
A system-scoped contract test that checks every place a password is written refuses a breached password. It exercises signup, the authenticated change and the reset-link path over HTTP. A final canary test pins the list of password-setting routes against the bundled OpenAPI contract. A new route that sets a password fails the canary until someone adds it on purpose and gives it a breach-check case.

## Key elements
- `BREACHED_PASSWORD` (`'Password1!'`): an entry on the breached-password list that is within the length bounds, so only the list can reject it.
- `PasswordSetPath`: interface with a `name` and an `attempt()` function. `attempt()` tries to set the breached password through the real route. It returns the `response` and an `assertNoChange()` check.
- `signupPath`: `POST /account/signup`. `assertNoChange` checks that no user row exists for the email.
- `changePath`: `POST /account/password`. It authenticates as `'user'` and sends the current password. `assertNoChange` checks that the old password still logs in (200).
- `resetPath`: `POST /account/password/reset/confirm`. It plants a `'password'` token for a fresh user. `assertNoChange` checks that the old password still logs in.
- `describe.each([signupPath, changePath, resetPath])`: asserts each path answers 422 and writes nothing.
- `describe('signup and the length-only rule')`: asserts signup refuses `12345678`, which satisfies the length bounds and nothing else, with 422.
- `RawSpec`, `SPEC_FILE`, `bodySchemaNames`, `operationsThatSetAPassword()`: read `openapi.yaml` from `REPO_ROOT` and parse it with YAML. They list every operation whose request-body schema has a property that `$ref`s `PasswordNew`, as sorted `"METHOD /route"` strings.
- `describe('the routes that can set a password')`: asserts that list equals exactly `POST /account/password`, `POST /account/password/reset/confirm` and `POST /account/signup`.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effects, as `import '@tests/contract'`.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to prepare the test database.
- `tests/support/http.ts`: provides `api()` (the supertest client) and `authenticateAs()` (a user plus a bearer token).
- `tests/support/paths.ts`: provides `REPO_ROOT`, used to locate the bundled contract file.
- `src/modules/users/tests/factories.ts`: provides `createUser`, `PLAIN_PASSWORD` and `userRepository`.
- `src/modules/users/repository.ts`: is the source of `userRepository`, used by the signup check. The test imports it through the factories file.
- `src/modules/account/tests/factories.ts`: provides `plantToken`, used to seed the reset token.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- The three entry points are not three independent implementations. According to the header, change and reset both end at `src/modules/account/services/password.ts#passwordWrite`. Signup runs its own check in `signup.ts#signup`.
- The canary reads the bundled `openapi.yaml`, which `npm run contracts:bundle` writes. A stale or missing bundle affects that test.
- Password-setting is identified by a `$ref` ending in `/PasswordNew`. Operations that only prove a password (login, re-auth, delete-account) are excluded.
- The breached list lives in `src/modules/account/rules.breached-passwords.txt`.
