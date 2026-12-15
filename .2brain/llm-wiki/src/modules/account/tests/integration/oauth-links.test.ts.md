---
source: src/modules/account/tests/integration/oauth-links.test.ts
source_sha256: 975ebe45ca2b220672b6bcf381963e4647ac9cf07bf780194b0fe30c08367063
context_sha256: c0eb6a644a13098b91757fbbc57e6f05429b9c4b0be47aaf9623c00bb6fd165d
generated_at: 2026-12-14T11:51:01.039216+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/oauth-links.test.ts

## Purpose
Integration tests for the "connected accounts" feature of the account module. They cover listing the OAuth providers linked to the caller (`GET /account/oauth/links`), disconnecting one (`DELETE /account/oauth/links/{provider}`) behind a fresh-session requirement, and the reset-confirm email that names the providers still connected.

## Key elements
- `mockOutbox` and the `jest.mock` of `@infrastructure/adapters/mailer`: the real module is kept, but `enqueueEmail` is replaced with a stub that pushes `{ template, data }` onto `mockOutbox`. Tests can then inspect queued mail.
- `setupTestDb()` and a `beforeEach` that sets `NODE_MAIL_TRANSPORT=outbox` and clears `mockOutbox`. An `afterEach` restores real timers.
- `linkedAccount()`: creates a verified user, links `google` and `github` through `userRepository.linkOAuthAccount` (both with `connectedAt` 2026-01-01), logs in through `/account/login`, and returns `{ user, bearer, cookie }`. `cookie` is the `__Host-session` cookie.
- `linksOf(userId)`: reads the stored provider names straight from the database through `findByIdWithCredentials`.
- `resetFor(token)`: calls `POST /account/password/reset/confirm` with the replacement password.
- `describe` blocks:
  - **GET links**
    - The response lists providers with `connectedAt` and never exposes the provider subject ID.
    - A password-only account gets an empty list.
    - An anonymous caller gets 401.
  - **DELETE link**
    - It removes only the named provider.
    - A provider that isn't connected returns 404.
    - The last sign-in method can be removed, because forgot-password can recover the account.
    - A stale session returns 401 `REAUTH_REQUIRED`.
    - A caller can't affect another account's links. The other user gets 404 and the owner's two links remain.
  - **Reset-confirm mail**
    - The `account.reset-confirm` mail's `providers` field contains `Google, Github` when both are linked.
    - It matches `/No Google or GitHub sign-in/` when none are linked.

## Relationships
- `@tests/http` (`tests/support/http.ts`) supplies `api()`, the HTTP client used for every request.
- `@tests/setup-test-db`, `@tests/environment` and `@tests/clock` supply DB setup, `setEnvironment`, and `freezeDate`/`advanceDate`.
- `@tests/cookies` supplies `cookieHeader`, which extracts the session cookie from the login response.
- `@kernel/config` supplies `reauthWindowSeconds('sensitive')`, which sets how far the clock is advanced to make the session stale.
- `@modules/users/tests/factories` supplies `createUser`, `userRepository`, `PLAIN_PASSWORD` and `REPLACEMENT_PASSWORD`. The repository itself lives in `src/modules/users/repository.ts`.
- `../factories` (`src/modules/account/tests/factories.ts`) supplies `plantToken`, which seeds a password-reset token.
- `tests/support/api.ts` is a listed neighbor, but the file doesn't import it directly.

## Notes
- The freshness test freezes time, advances it past the sensitive re-auth window, then refreshes through the cookie. The refreshed token carries an old `auth_time`, so the DELETE is rejected with `REAUTH_REQUIRED`.
- Mail is asserted by finding `account.reset-confirm` in `mockOutbox`. Provider names in that mail are title-cased (`Google, Github`).
- Link order in the GET response matches insertion order (google, then github).
