---
source: tests/unit/i18n/email-locale.test.ts
generated_at: 2026-12-19T12:42:45.344441+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/i18n/email-locale.test.ts

## Purpose
Unit tests guarding the design in which an email's language is decided by the producer, not the worker. A request's locale lives in an async-local-storage store that does not survive the queue. So the producer translates while the request is alive, and the queued payload carries finished copy. The worker is language-blind. The tests check that the producer resolves in the requested language, and that the worker renders whatever it is given regardless of the surrounding locale.

## Key elements
- **`sendMailMock`**: replaces SMTP by mocking the `nodemailer` package's `createTransport`, not the repo's `sendTemplatedEmail` wrapper. Assertions are made on the HTML and subject it receives.
- **`publishToQueueMock` / `isQueueEnabledMock`**: mock `@infrastructure/adapters/queue` (`publishToQueue`, `isQueueEnabled`). The queue is enabled by default.
- **`REQUEST`**: a minimal `EmailJobPayload['request']`.
- **`BODY`**: the English and Italian `reset-confirm` body strings, read from the account module's English and Italian locale JSON files (`@modules/account/locales/en.json` and `it.json`, imported by the test).
- **`jobFor(locale)`**: builds a job as `enqueueEmail` would have published it. It calls `resetConfirmEmail(locale, 'Ada')` and maps the result to `{ request, templateName, data }`. No locale is added.
- **`sentHtml()`**: returns the HTML from the first `sendMail` call.
- **Producer suite** ("the producer resolves the copy before publishing"), which calls `enqueueEmail` from `@infrastructure/adapters/mailer`:
  - The published payload holds the finished Italian body and subject.
  - The payload has no top-level `locale` property. `data.locale` is `'it'` (the `<html lang>` value) and `data.footer` contains the Italian footer text.
  - Wrapping the call in `runWithLocale('en', …)` does not change the result. The locale argument wins over the ambient scope.
- **Worker suite** ("the email worker renders the copy it was given"), which calls `handleEmailJob` from `@infrastructure/adapters/email.worker`:
  - An Italian job produces the Italian body and `<html lang="it"`. An English job produces the English body.
  - An Italian job run inside `runWithLocale('en', …)` is still sent in Italian.
  - A job with no recipient, or one with no template, resolves to `false` (nack) and sends nothing.
  - A rejected SMTP send makes `handleEmailJob` reject (`'smtp refused'`), so the job is retried and not dead-lettered.

## Relationships
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`): supplies `runWithLocale`, used to set a deliberately conflicting ambient locale. `context.ts` is the store behind it.
- `@modules/account/emails` (`src/modules/account/emails.ts`): `resetConfirmEmail(locale, name)` builds the subject, template name and data that the tests feed to the producer and the worker.
- `@types` (`src/types/index.ts`): provides the `EmailJobPayload` type.
- Also depends on the account module's locale JSON files, and on the mailer, email worker and queue adapters under `@infrastructure/adapters`. Those adapters are not among the listed graph neighbors.

## Notes
- `enqueueEmail` and `handleEmailJob` are imported dynamically inside each test, after the `jest.mock` calls.
- The `@modules/account/emails` import comes after the mock setup.
- `false` from the worker means "unprocessable, discard". A rejection means "retry". The test comments say the same two-case shape is used by every queue worker in the codebase.
- The tests assert on the copy, meaning the rendered HTML and the subject. They do not test SMTP delivery.
