---
source: src/modules/account/tests/integration/email-change-ttl.test.ts
source_sha256: a09bcd8d4baa5089bf2bccdb23628b529e81a729da89b46d8ce21ee91798df7d
context_sha256: 232a58ab4d79e2fcc2fd7f84c554f9a04a3a68574a4be6d7aa6c1e2fad1a5f3d
generated_at: 2026-12-14T11:48:02.674446+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/email-change-ttl.test.ts

## Purpose
Integration test that pins the lifetimes of the two links created by an email change request: the confirmation link sent to the new address (24 hours) and the undo link sent to the old address (7 days). The expected values are written as literal durations rather than imported constants. The test therefore checks what the account page and the mail promise, and doesn't just mirror what the code reads.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `beforeEach` hook: calls `setEnvironment({ NODE_MAIL_TRANSPORT: 'outbox' })`, so mail goes to an outbox and isn't sent.
- `HOUR_MS`: local constant for one hour in milliseconds.
- `describe('an email change request')` with one test:
  - Authenticates as a `'user'` via `authenticateAs`.
  - Sends `POST /account/email-change` with the bearer token and `{ email: 'new@example.com' }`, and expects status 200.
  - Loads the user's token rows with `tokenRowsOf(user.id)`.
  - Computes each token's lifetime as `expiresAt - sentAt` through a local `lifetimeOf(type)` helper.
  - Asserts `email-change` is `24 * HOUR_MS` and `email-change-undo` is `7 * 24 * HOUR_MS`.

## Relationships
- `src/modules/account/tests/factories.ts`: supplies `tokenRowsOf`, which reads the user's token rows.
- `tests/support/http.ts`: supplies `api` (the HTTP test client) and `authenticateAs` (returns `{ user, bearer }`). It is imported through the `@tests/http` alias.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb` for database lifecycle.
- `tests/support/environment.ts`: supplies `setEnvironment`, used to select the outbox mail transport.
- `tests/support/api.ts`: listed as a neighbor, but the file doesn't import it directly. It may be reached through `http.ts`.

## Notes
- If a lifetime changes on purpose, update the literals here too. The test deliberately doesn't reference the production constants.
- Lifetimes are measured from `sentAt` to `expiresAt` on the stored rows, so the test doesn't depend on the current time.
