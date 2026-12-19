---
source: tests/unit/i18n/email-locale.test.ts
source_sha256: d1c961a1bb44839ea075d6a8ac4ca2b496b0b8df46223150b45c7c2badf1713e
context_sha256: 0e0e59e39e994fa0ecc7828330508055d9888db9d8df97e3b57470be751c6b56
<<<<<<< HEAD
generated_at: 2026-12-14T16:11:35.698269+00:00
=======
generated_at: 2026-12-19T06:34:01.720711+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/i18n/email-locale.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Unit tests guarding the design in which an email's language is decided by the producer, not the worker. A request's locale lives in an ALS store, but `enqueueEmail` puts the job on a queue that `src/infrastructure/adapters/email.worker.ts` drains later, possibly in another process with no store. The producer therefore translates while the request is alive. The payload carries finished copy, and the worker is language-blind. The tests check both halves.

## Key elements
- **`sendMailMock`**: replaces SMTP. It is installed by mocking the `nodemailer` package (`createTransport`), not the repo's `sendTemplatedEmail` wrapper.
- **`publishToQueueMock` / `isQueueEnabledMock`**: replace `publishToQueue` and `isQueueEnabled` from `@infrastructure/adapters/queue`.
- **`REQUEST`**: a minimal `EmailJobPayload['request']` (`to`, `subject`).
- **`BODY`**: the English and Italian `account.email['reset-confirm'].body` strings, read from the account locale JSON files.
- **`jobFor(locale)`**: builds a job as `enqueueEmail` would publish it, from `resetConfirmEmail(locale, 'Ada')`. It holds the request, `templateName` and `data`, and no locale.
- **`sentHtml()`**: the `html` passed to the first `sendMail` call.
- **Producer suite**
  - Italian copy and subject end up in the published payload.
  - The payload has no `locale` property. `data.locale` is `'it'` because it is the `<html lang>` value, and `data.footer` contains "Inviata dal nostro team.".
  - The locale argument wins over an ambient `runWithLocale('en', …)`.
- **Worker suite** (`handleEmailJob`)
  - An Italian job renders the Italian body and `<html lang="it"`.
  - An English job renders the English body.
  - Running inside `runWithLocale('en', …)` still gives Italian output.
  - A job with no recipient or no template resolves `false` and sends nothing.
  - A failed send rejects (`smtp refused`), so the job is retried.

## Relationships
- `src/modules/account/emails.ts` supplies `resetConfirmEmail`, the builder that resolves copy for a given locale. Its output (`subject`, `template`, `data`) feeds both suites.
- `src/infrastructure/i18n/index.ts` supplies `runWithLocale`, used to set a deliberately conflicting ambient locale.
- `src/types/index.ts` supplies the `EmailJobPayload` type for `REQUEST`.
- `@infrastructure/adapters/mailer` (`enqueueEmail`) and the email worker (`handleEmailJob`) are the units under test. Both are imported dynamically inside each case. They are not graph neighbors of this file.
- `@infrastructure/adapters/queue` and `nodemailer` are mocked.
- `@modules/account/locales/{en,it}.json` supply the expected strings.

## Notes
- The mock variables are named with a `Mock` suffix, so Jest's `jest.mock` factory hoisting allows the factories to reference them. `resetConfirmEmail` is imported statically after the mocks.
- The false/reject distinction in the worker is deliberate. `false` means the job is unprocessable and is discarded, so it is not redelivered forever. A rejection leaves the job to be retried, because an SMTP failure says nothing about the job itself.
- The producer suite resets `isQueueEnabledMock` and `publishToQueueMock` to their enabled and successful defaults in `beforeEach`. The worker suite only calls `jest.clearAllMocks()`.
>>>>>>> core
