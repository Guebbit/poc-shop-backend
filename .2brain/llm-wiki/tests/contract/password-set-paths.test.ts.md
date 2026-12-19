---
source: tests/contract/password-set-paths.test.ts
<<<<<<< HEAD
source_sha256: ca1bc1fdc619dd6594c2d1178cdada596649acd821ce77a665fcf334c85d23eb
context_sha256: 33451c402aee9f1825086e80371004455575e6a348db41325dcfb93b99422d49
generated_at: 2026-12-14T15:18:53.530335+00:00
=======
generated_at: 2026-12-19T06:27:35.402647+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/contract/password-set-paths.test.ts

## Purpose
<<<<<<< HEAD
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
=======
A system-scoped contract test that checks every place a password gets written refuses a breached password. The three owner-only entry points are signup, the authenticated change and the reset/setup link. Each is exercised over HTTP in one parameterized suite, so no entry point can skip the breach check. A canary test reads the bundled OpenAPI spec and pins the exact list of password-setting routes. A new route that sets a password therefore fails the test until someone adds it on purpose.

## Key elements
- `BREACHED_PASSWORD` (`'Password1!'`): an entry in `src/modules/account/rules.breached-passwords.txt`. It is within the length bounds, so only the breach list can refuse it.
- `PasswordSetPath`: interface with a `name` and an `attempt()` function. `attempt()` tries to set the breached password and returns the `response` plus an `assertNoChange()` check.
- `signupPath`: `POST /account/signup`. `assertNoChange` checks that no user row exists for the email.
- `changePath`: `POST /account/password`. It authenticates as `'user'` and sends the current password. `assertNoChange` checks that logging in with the old password still returns 200.
- `resetPath`: `POST /account/password/reset/confirm`. It plants a `'password'` token, then confirms with the breached password. `assertNoChange` checks that the old-password login still works.
- `describe.each([...])('$name refuses a breached password')`: asserts 422 and no change for each path.
- `signup and the length-only rule`: signup with `'12345678'` must return 422. It is a common password that passes the length bounds.
- `RawSpec`, `SPEC_FILE`, `bodySchemaNames`, `operationsThatSetAPassword`: read the bundled `openapi.yaml` from `REPO_ROOT`. They find operations whose request-body schema has a property that `$ref`s `PasswordNew`, and return a sorted list of `METHOD /route` strings.
- `the routes that can set a password`: asserts that list equals exactly `POST /account/password`, `POST /account/password/reset/confirm` and `POST /account/signup`.

## Relationships
- `tests/support/contract.ts`: imported for its side effects as `@tests/contract`.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to prepare the test database.
- `tests/support/http.ts`: supplies `api()` (supertest client) and `authenticateAs()` (returns the user and a bearer token).
- `tests/support/paths.ts`: supplies `REPO_ROOT`, used to locate the bundled `openapi.yaml`.
- `src/modules/users/tests/factories.ts`: supplies `createUser`, `PLAIN_PASSWORD` and `userRepository`.
- `src/modules/users/repository.ts`: the repository behind `userRepository`. The signup check uses it to confirm no row was created.
- `src/modules/account/tests/factories.ts`: supplies `plantToken`, which creates the reset token.
- `tests/support/api.ts`: listed as a graph neighbor. The file imports nothing from it directly. It likely sits behind the `@tests/http` helpers.

## Notes
- The module header explains that change and reset share one write, `src/modules/account/services/password.ts#passwordWrite`. They are two entry points on one already-tested rule. Signup runs its own check (`signup.ts#signup`), which is why it needs its own cases.
- The canary depends on the bundled `openapi.yaml`, which `npm run contracts:bundle` writes. A stale or missing bundle affects that test.
- The canary only detects routes whose body schema has a property referencing `PasswordNew`. Routes that only prove a password (login, re-auth, delete-account) are intentionally excluded.
>>>>>>> core
