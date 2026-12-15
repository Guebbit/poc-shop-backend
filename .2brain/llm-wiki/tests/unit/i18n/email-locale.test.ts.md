---
source: tests/unit/i18n/email-locale.test.ts
source_sha256: d1c961a1bb44839ea075d6a8ac4ca2b496b0b8df46223150b45c7c2badf1713e
context_sha256: 0e0e59e39e994fa0ecc7828330508055d9888db9d8df97e3b57470be751c6b56
generated_at: 2026-12-14T16:11:35.698269+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/i18n/email-locale.test.ts

## Purpose
Unit tests guarding the design in which an email's language is decided by the producer, not the worker. `enqueueEmail` crosses a queue boundary where no locale store (ALS) exists, so the producer must translate while the request is alive. The queued payload then carries finished copy, and the email worker has to render it without caring about the surrounding locale.

## Key elements
- **`sendMailMock`**: replaces SMTP by mocking the `nodemailer` package's `createTransport`, not the repo's `sendTemplatedEmail` wrapper.
- **`publishToQueueMock` / `isQueueEnabledMock`**: mock `@infrastructure/adapters/queue`. They capture what the producer publishes, and the queue-enabled flag is controllable.
- **`REQUEST`**: a minimal `EmailJobPayload['request']`.
- **`BODY`**: the English and Italian `reset-confirm` body strings, read from the account module's English and Italian locale JSON files (imported from `@modules/account/locales`).
- **`jobFor(locale)`**: builds a job as `enqueueEmail` would publish it, from `resetConfirmEmail(locale, 'Ada')` output. It has no locale field.
- **`sentHtml()`**: returns the HTML passed to the mocked `sendMail`.
- **Producer suite** ("the producer resolves the copy before publishing"):
  - The queued payload holds the finished Italian body and subject.
  - The payload has no top-level `locale`. `data.locale` is `'it'`, which is the `<html lang>` value, and the footer is already Italian.
  - Calling inside `runWithLocale('en', …)` with an `'it'` argument still yields Italian, so the argument wins over the ambient scope.
- **Worker suite** ("the email worker renders the copy it was given"):
  - `handleEmailJob` sends Italian and English jobs in the matching language and returns `true`. The Italian case also checks `<html lang="it"`.
  - It sends Italian even when run inside `runWithLocale('en', …)`.
  - It returns `false` (nack, no send) for a job with no recipient or no template.
  - A failed SMTP send rejects rather than returning `false`, so the job is retried rather than dead-lettered.

## Relationships
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`): supplies `runWithLocale`, used to set a deliberately conflicting ambient locale.
- `src/modules/account/emails.ts`: `resetConfirmEmail` is the content builder whose output (`subject`, `template`, `data`) feeds both the producer and worker tests.
- `src/types/index.ts`: supplies the `EmailJobPayload` type used for the request shape.
- `src/infrastructure/i18n/context.ts`: no direct import. It is the ALS store behind `runWithLocale`.

## Notes
- `enqueueEmail` (from `@infrastructure/adapters/mailer`) and `handleEmailJob` (from `@infrastructure/adapters/email.worker`) are imported dynamically inside each test, after the `jest.mock` calls. `resetConfirmEmail` is imported statically.
- The locale-ignoring tests deliberately run under the wrong locale (`'en'` around `'it'` content) to prove the result does not depend on ambient state.
- The worker's return contract is `false` for unprocessable jobs, which are discarded. A thrown error means retry.
