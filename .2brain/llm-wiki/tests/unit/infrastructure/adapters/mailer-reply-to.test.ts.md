---
source: tests/unit/infrastructure/adapters/mailer-reply-to.test.ts
source_sha256: caf90540a5cb5599cba5c3eafda0e548b58c5d4c779a6860b97bed02ce0d5a21
context_sha256: 9ab94cc980b4fbd5afb49a431a811aeaf126fbc4e51490c0eea99ac2afb88d88
generated_at: 2026-12-14T16:15:44.373770+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/mailer-reply-to.test.ts

## Purpose
Unit tests for the `Reply-To` rule in `src/infrastructure/adapters/mailer.ts`. They check that a mail naming no `replyTo` gets the support address, a mail with a named `replyTo` keeps it, and `noReplyTo` sends no `replyTo` header at all. The `noReplyTo` case covers mails whose replies must reach nobody, such as a link-only mail to a help-desk mailbox. The file is tagged `// requires-module: account`.

## Key elements
- `sendMailMock`: a `jest.fn()` resolving `{ messageId: 'smtp-1' }`. It stands in for the SMTP send, and the tests assert on how it was called.
- `jest.mock('nodemailer', ...)`: replaces `createTransport` so it returns an object whose `sendMail` is `sendMailMock`.
- `DATA`: placeholder template data (locale `'en'`, empty strings, empty `lines`). It satisfies what the `account.reset-confirm.ejs` template needs and is irrelevant to the assertions.
- `beforeEach`: clears mocks, re-arms the mock's resolved value, and sets `NODE_SUPPORT_EMAIL` to `desk@example.com` via `setEnvironment`.
- `sentFor(request)`: helper that calls `sendTemplatedEmail(request, 'account.reset-confirm', DATA)` and resolves to the first argument passed to `sendMail` (the message handed to nodemailer).
- Test cases in `describe('Reply-To')`:
  - With no `replyTo`, the message has `replyTo: 'desk@example.com'`.
  - With a named `replyTo`, the message keeps `ada@example.com`.
  - With `noReplyTo: true` beside a named `replyTo`, the message has no `replyTo` property.

## Relationships
- `src/infrastructure/adapters/mailer.ts`: the unit under test. The file imports `sendTemplatedEmail` from it and inspects the message it passes to nodemailer's `sendMail`.
- `tests/support/environment.ts`: supplies `setEnvironment` (imported as `@tests/environment`), which sets `NODE_SUPPORT_EMAIL` so the support-address fallback is deterministic.

## Notes
- `jest.mock('nodemailer', ...)` appears before the `mailer` import, and the factory refers to `sendMailMock`, so declaration order matters. Reorder with care.
- The tests run the real `account.reset-confirm` template path with dummy data; only the SMTP transport is mocked.
