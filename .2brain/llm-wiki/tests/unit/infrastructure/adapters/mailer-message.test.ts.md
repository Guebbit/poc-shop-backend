---
source: tests/unit/infrastructure/adapters/mailer-message.test.ts
source_sha256: 393441f10fed5bc2c3a6008dbe77b13d0f8108ef469700128b1908221ee7f8da
context_sha256: 54f5e16d14b5f6e737faea83c12e7509879b5d815daaab94a2d48a800853cad3
generated_at: 2026-12-14T16:15:38.147191+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/mailer-message.test.ts

## Purpose
Unit tests for the message that `sendTemplatedEmail()` builds in `src/infrastructure/adapters/mailer.ts`. They check that the outgoing email is assembled from named fields only, so a queued job cannot inject fields the sender never intended to allow. The tests call `sendTemplatedEmail()` end to end with the SMTP send mocked. The file is tagged `// requires-module: account`.

## Key elements
- `sendMailMock`: a `jest.fn()` resolving `{ messageId: 'smtp-1' }`. It replaces `sendMail` on the transport returned by the mocked `nodemailer.createTransport`. Each case reads its first argument from `mock.calls`.
- `DATA`: placeholder template data (empty strings, `lines: []`, `locale: 'en'`) for the `account.reset-confirm` template. Its values are irrelevant to the assertions.
- `beforeEach`: clears all mocks and re-arms `sendMailMock`'s resolved value.
- Test cases, all in `describe('sendTemplatedEmail — the message it builds')`:
  - **Forged job:** extra keys (`from`, `cc`, `bcc`, `headers`, `envelope`) do not reach the sent message. `from` is not the attacker's address, while `to` and `subject` pass through.
  - **Reply-To:** `replyTo` is passed through when given. Otherwise it falls back to `process.env.NODE_SUPPORT_EMAIL`.
  - **Thread headers:** `messageId`, `inReplyTo` and `references` (set to the `inReplyTo` value) are set only when the producer names them. Otherwise `messageId` and `inReplyTo` are absent.
  - **No attachments:** the sent message has no `attachments` key when the request names none.
  - **Legacy attachments:** a job queued by an older release with `attachments` is still sent, but without the attachments key. The test is a guard that stays green only while the named-field build drops the key.

## Relationships
- Imports `sendTemplatedEmail` from `@infrastructure/adapters/mailer` (`src/infrastructure/adapters/mailer.ts`), the only unit under test. Every case calls it directly and inspects the message it passes to the mocked `sendMail`.

## Notes
- The mock for `nodemailer` is declared before the mailer import, so the mailer gets the fake transport.
- The forged and legacy jobs are held in variables, not passed as object literals. This avoids TypeScript excess-property errors, and the tests exercise inputs the type would normally reject.
- The tests use `not.toHaveProperty` to check that keys are absent, not merely undefined.
- The reply-to fallback assertion depends on the `NODE_SUPPORT_EMAIL` environment value, whatever it is set to when the test runs.
