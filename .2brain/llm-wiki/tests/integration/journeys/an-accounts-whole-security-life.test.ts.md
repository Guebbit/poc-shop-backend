---
source: tests/integration/journeys/an-accounts-whole-security-life.test.ts
source_sha256: 0cd1ad36a9a77662b0177ae91e78136a08e53f838ecd41d17b67f967cb7a65e3
context_sha256: 8fd26ac067edf3e83de8ee6c9ddb52875f53c2d207063c838422ed345c911ccb
generated_at: 2026-12-14T15:39:58.716663+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/an-accounts-whole-security-life.test.ts

## Purpose
A single end-to-end Jest journey test that follows one account through its whole security lifecycle: signup behind a human check, TOTP second factor, an API key, a password reset that kills other sessions and the key, a step-up (re-auth) guarding an email change, and the two links that must expire (the email-change undo link and the data export). It finishes by checking that the audit trail and the mails sent tell the same story.

## Key elements
- `ACCOUNT` — fixture holding the email, username, two passwords (`password`, `replacement`) and the new address (`movedTo`).
- `DAY_MS` — one day in milliseconds, used for clock jumps and key expiry.
- `signIn(email, password, code)` — logs in via `/account/login`, then completes `/account/login/2fa` with a TOTP code. Returns the response and the `__Host-session` cookie. The caller turns the cookie into a bearer once, because a refresh token is single-use.
- `beforeEach` / `afterEach` — enable outbox mail and the ALTCHA stub, and restore real timers.
- The single test, `keeps the account safe from signup to the last lapsed link`, runs these stages in order:
  1. Signup with a solved challenge, email verification from the mail, then `seedMembership` makes the account a tenant admin in `DEPLOYMENT_TENANT_ID`.
  2. TOTP enrolment (setup and confirm). Arming ends the arming session (401), so the account signs in again with a code.
  3. Mint an API key (`read:WebhookSubscription`) and use it on `/webhooks/subscriptions`.
  4. Password reset: the old session and the key both return 401, and an `api-keys.revoked` mail arrives.
  5. With the clock frozen, a session goes stale after 901 s. Email change then returns 401 `REAUTH_REQUIRED` (`methods: ['otp']`). `/account/reauth` with password and OTP fixes it, and the change succeeds.
  6. The new address verifies. The old address received an `account.email-change-notice` mail. After 8 days the undo link returns 422, and the `reap:previous-emails` job reports `{ cleared: 1 }`.
  7. Data export: request (202), `settleInlineExports()`, `account.export-ready` mail, download. After 8 days the file and the export record both return 404, and `reap:account-exports` reports `rows: 1`.
  8. Audit check: `/audit` is parsed with `ListAuditEntries200Response` via `bodyOf` and must contain the expected action names (for example `auth.signup`, `auth.reauth`, `auth.data_export.requested`). Counts of the `account.two-factor-changed`, `api-keys.minted` and `account.reset-confirm` mails are also asserted.

## Relationships
- `src/kernel/access/tenant.ts` — supplies `DEPLOYMENT_TENANT_ID` for the admin membership.
- `src/modules/access/tests/factories.ts` — `seedMembership` grants the admin role after signup.
- `src/modules/account/services/export.ts` — `settleInlineExports` completes the export inline.
- `tests/support/*`:
  - `http` — `api`, `bearerForCookie`, `loginBearer`.
  - `altcha` — `solvedChallenge`, `useAltcha`.
  - `journey-mail` — `useOutboxMail`, `waitForMail`, `mailsTo`.
  - `clock` — `freezeDate`, `advanceDate`.
  - `totp` — `codeFor`.
  - `drain` — `runJob`.
  - `cookies` — `setCookie`.
  - `body-of` — `bodyOf`.
  - `setup-test-db` — `setupTestDb`.
  - `contract` — imported for side effects.
- `api.ts` is a listed neighbor but is not imported directly in this file.

## Notes
- The clock only moves forward. Each jump is followed by a fresh sign-in, because sessions last a day and TOTP codes change every 30 s. `codeFor(secret, n)` is called with an offset so that each sign-in uses a code for a step not yet used.
- Because the role is granted after signup, the account has no app yet. `loginBearer(..., { arm: false })` is used and TOTP is enrolled manually.
- The reauth response may carry either `token` (JWT session) or `sessionToken` (cookie session). The test accepts both.
- The `api-keys.revoked` mail is sent after the response by a domain-event handler, so the test uses `waitForMail`.
- An export past its retention but not yet swept already counts as absent (404) before `reap:account-exports` runs.
