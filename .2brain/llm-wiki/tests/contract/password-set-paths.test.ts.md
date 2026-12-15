---
source: tests/contract/password-set-paths.test.ts
source_sha256: ca1bc1fdc619dd6594c2d1178cdada596649acd821ce77a665fcf334c85d23eb
context_sha256: 33451c402aee9f1825086e80371004455575e6a348db41325dcfb93b99422d49
generated_at: 2026-12-14T15:18:53.530335+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/password-set-paths.test.ts

## Purpose
A system-scoped contract test that checks every place a password can be written refuses a breached password (`Password1!`) with HTTP 422 and leaves no trace. It tests the rule once across all entry points instead of once per bug. A final canary test reads the bundled OpenAPI spec and pins the exact set of routes that can set a password, so a new one can't appear unnoticed.

## Key elements
- `BREACHED_PASSWORD`: `'Password1!'`. It is listed in `src/modules/account/rules.breached-passwords.txt` and is within the length bounds, so only the breach list can refuse it.
- `PasswordSetPath`: interface with a `name` and an `attempt()`. `attempt()` tries to set the breached password over HTTP and returns `{ response, assertNoChange }`.
- `signupPath`: `POST /account/signup`. Its no-change check is that no user exists for the email.
- `changePath`: `POST /account/password`. It authenticates as `user` and sends the current password. Its no-change check is that logging in with the old password still returns 200.
- `resetPath`: `POST /account/password/reset/confirm`. It plants a `'password'` token for a new user. Its no-change check is that the old password still logs in.
- `describe.each([signupPath, changePath, resetPath])`: asserts 422 and the no-change check for each path.
- `describe('signup and the length-only rule')`: `12345678` passes the length bounds but is still refused with 422 at signup.
- `RawSpec`, `SPEC_FILE`, `bodySchemaNames`, `operationsThatSetAPassword`: read `openapi.yaml` from `REPO_ROOT` and return a sorted list of `METHOD route` strings. An operation is included when its request body schema has a property that `$ref`s `PasswordNew`.
- Canary test: expects exactly `POST /account/password`, `POST /account/password/reset/confirm` and `POST /account/signup`. A new password-setting route fails it until it is added deliberately along with a breach-check case.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effects.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to set up the test database.
- `tests/support/http.ts` (`@tests/http`): provides `api()` for supertest requests and `authenticateAs()` for the bearer token. `tests/support/api.ts` is a graph neighbour, but this file does not import it directly.
- `src/modules/users/tests/factories.ts`: provides `createUser`, `PLAIN_PASSWORD`, and `userRepository`, which is re-exported from the users repository (`src/modules/users/repository.ts`). The signup check uses it to look up the email.
- `src/modules/account/tests/factories.ts`: `plantToken` creates the reset token.
- `tests/support/paths.ts`: provides `REPO_ROOT`, used to locate the bundled spec file.

## Notes
- Change and reset both end at the shared `src/modules/account/services/password.ts#passwordWrite`, so they are two entry points to one rule. Signup runs its own check (`signup.ts#signup`).
- The spec file is the bundled contract written by `npm run contracts:bundle`. The canary reads it from disk, so it must be built first.
- Staff routes are expected not to set passwords. The canary enforces that only the owner's three routes do.
