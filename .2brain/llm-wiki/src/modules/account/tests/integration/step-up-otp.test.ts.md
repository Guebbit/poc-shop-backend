---
source: src/modules/account/tests/integration/step-up-otp.test.ts
source_sha256: c05e22857835069ff9d0899b58d0809db109428e0017304dde8e3927715e45e9
context_sha256: 43868220aa273b2e53d25002ca178f1def43f6babf4998f819987147ac930c8a
generated_at: 2026-12-14T11:55:26.486988+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/step-up-otp.test.ts

## Purpose
Integration tests for step-up authentication on accounts with a second factor (TOTP). They check that the identity routes (email change, password change, account deletion) require an `otp` proof in the session. They also check that re-authentication grants only what it proved, and that an email change can be undone from the old address's link. Accounts without 2FA are expected to see no new requirements.

## Key elements
- **`mockOutbox` and the `enqueueEmail` mock**: `jest.mock` on `@infrastructure/adapters/mailer` keeps the real module but replaces `enqueueEmail`. The mock records `{ to, template, data }` for each mail.
- **`sessionWith(userId, amr)`**: builds a session directly from the token layer with `continueSession` and `createAccessToken`, and returns a `Bearer` header and a `__Host-session` cookie. It stands in for a session that existed before the factor was armed.
- **`tokenOfLastMail(template)`**: pulls the `token=` value out of the last mail's `linkUrl` for that template. It throws if no such mail was queued.
- **`armedAccount(email?)`**: creates a verified user, logs in, runs TOTP setup and confirm, then calls `forgetSessionEpoch`. It returns the user and the backup codes.
- **`statusOf`, `emailOf`, `undo`, `requestChange`**: small helpers. `emailOf` reads the stored email via `userRepository.findByIdWithCredentials`. `undo` posts to `/account/email-change/undo`. `requestChange` posts to `/account/email-change`.
- **`requested()`**: sets up a pending email change from `old@example.com` to `new@example.com`. It returns the undo token (from the `account.email-change-notice` mail) and the confirm token (from the `account.verify-request` mail).
- **Test groups**:
  - *The identity routes, for an account with a second factor*:
    - A `['pwd']` session gets 401 `REAUTH_REQUIRED` with `details.methods: ['otp']`.
    - A `['pwd','otp']` session passes.
    - Password change and deletion are gated the same way.
    - An account with no 2FA is unaffected.
  - *`POST /account/reauth` with an otp*:
    - A password-only re-auth drops `otp` from a session that had it.
    - A valid backup code earns `otp`.
    - A wrong code returns 422, and a locked account returns 429.
    - A wrong password does not spend a code attempt (`mfaFailures` stays 0).
    - A code from an account with no factor armed returns 422.
  - *Undoing an email change*:
    - Undoing after confirmation restores the old email, clears `previousEmail` and sets `tokensValidAfter`. The endpoint returns 204.
    - Undoing while the change is pending cancels it and invalidates the confirmation link.
    - The file's visible content ends partway through this group.

## Relationships
- `src/modules/account/session/jwt.ts`: supplies `createAccessToken` and `continueSession`, which `sessionWith` uses to mint sessions with chosen `amr` claims.
- `src/modules/users/tests/factories.ts`: supplies `createUser`, `userRepository`, `PLAIN_PASSWORD` and `REPLACEMENT_PASSWORD`.
- `src/modules/users/repository.ts`: the `userRepository` used here is read with `findByIdWithCredentials` and written with `updateMany` (to simulate an MFA lockout).
- `src/modules/account/tests/factories.ts`: the file imports `plantToken` and `removeTokensOfKind`. They are not used in the visible portion.
- `tests/support/http.ts`: `api()` makes the HTTP calls.
- `tests/support/setup-test-db.ts`: `setupTestDb()` handles database setup.
- `tests/support/environment.ts`: `setEnvironment({ NODE_MAIL_TRANSPORT: 'outbox' })` runs before each test.
- `tests/support/totp.ts`: `codeFor` generates TOTP codes during 2FA confirmation.
- `tests/support/session-epoch.ts`: `forgetSessionEpoch` is called after arming 2FA.
- `tests/support/api.ts`: not referenced in the visible portion of the file.

## Notes
- `sessionWith` re-mints a session instead of creating a first session, because a first-session mint would refuse to issue one without the factor.
- `mockOutbox` is cleared in `beforeEach`.
- The `jest.mock` factory builds `mockOutbox` entries from the real mailer module's exports plus the stub, and the `mock` prefix lets the factory reference the variable.
