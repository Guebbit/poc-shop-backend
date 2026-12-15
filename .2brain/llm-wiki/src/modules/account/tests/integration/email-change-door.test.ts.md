---
source: src/modules/account/tests/integration/email-change-door.test.ts
source_sha256: 810733b365cc264582ec18eb4b73a3e070eb13c1582e87cc9ca8e1ea35bc1820
context_sha256: 6a75e610a4e167f97bfa875130e92882613c54d1716a5c076c0a5b6777cfed5d
generated_at: 2026-12-14T11:47:56.250871+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/email-change-door.test.ts

## Purpose
Integration test for `POST /account/email-change`, the single entry point for starting an email address change. It pins the unconditional step-up (fresh login) requirement, the repeat-request rules (current, pending, replaced, taken), the two mails sent, the audit row written, and that `PUT`/`PATCH /account` no longer accept an `email`. The armed-account `otp` proof lives in `step-up-otp.test.ts`, not here.

## Key elements
- **Audit port mock**: `jest.mock` replaces `@infrastructure/observability/audit` with `auditPortMock()` from `@tests/ports`, rather than spying on it.
- **`mockOutbox` / mailer mock**: `enqueueEmail` from `@infrastructure/adapters/mailer` is replaced to push `{ to, template }` into an in-memory array. The rest of the mailer module stays real.
- **`mailsTo(to, template)`**: counts queued mails of one template sent to one address.
- **`requestChange(bearer, email)`**: sends `POST /account/email-change` with the bearer token.
- **`pendingOf(userId)`**: reads the stored `pendingEmail` through `userRepository.findByIdWithCredentials`.
- **Setup**: `setupTestDb()`. `beforeEach` sets `NODE_MAIL_TRANSPORT=outbox` and clears the outbox. `afterEach` restores real timers.
- **`describe('POST /account/email-change')` cases**:
  - Success returns 200 with `email` unchanged and `pendingEmail` set. It sends `account.email-change-notice` to the old address and `account.verify-request` to the new one. It emits an audit event with outcome `success` and the account module's email-change-requested action.
  - A stale bearer (`staleBearerFor(user, 'sensitive')`) gets 401 `REAUTH_REQUIRED` even without a second factor. Nothing is saved and no mail is sent.
  - No session gets 401.
  - The current address, matched case-insensitively, gets 409 `EMAIL_ALREADY_CURRENT`.
  - The pending address, matched case-insensitively, gets 409 `EMAIL_CHANGE_ALREADY_PENDING` and no mail.
  - A different address after 61s (using `freezeDate`/`advanceDate`) replaces the pending one with 200 and sends new mails.
  - A different address inside the minute gets 429 `EMAIL_CHANGE_TOO_SOON`, and the first pending address is kept.
  - An address held by another account gets 409 `EMAIL_ALREADY_USED`.
  - Bodies `{}`, an invalid address, and an extra unknown key all get 422 (`it.each`).
- **`describe('PUT and PATCH /account no longer take an email')`**: both methods return 422 when sent `email`. The PATCH case also checks that no pending email is stored.

## Relationships
- `tests/support/http.ts`: provides `api`, `loginBearer`, `staleBearerFor`.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/environment.ts`: provides `setEnvironment`.
- `tests/support/clock.ts`: provides `freezeDate` and `advanceDate` for the one-minute replace window.
- `tests/support/ports.ts`: provides `observePort` and `auditPortMock`.
- `src/infrastructure/observability/audit.ts`: mocked, and `emitAuditEvent` is observed for the audit assertion.
- `src/modules/account/audit.ts`: exports `accountAuditActions`, whose email-change-requested action is the expected audit action.
- `src/modules/users/tests/factories.ts`: `createUser` and `userRepository` for seeding and reading state.
- `src/modules/users/repository.ts`: reached through the factories' `userRepository`, not imported directly.
- `tests/support/api.ts`: not imported directly. It is presumably used through `tests/support/http.ts`.

## Notes
- The one-minute throttle is exercised with fake dates. Only the replacement test calls `freezeDate()`, and `afterEach` resets with `jest.useRealTimers()`.
- Mail assertions are on template names and recipients only, not on content.
- Test accounts use `verifiedAt: new Date()`.
