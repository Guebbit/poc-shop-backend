---
source: tests/unit/infrastructure/adapters/email.worker.test.ts
source_sha256: 3f43b4b16e36b11d334947f8fcbe52e4de7fab3d35d2388887f53a883adff9e6
context_sha256: a5880974b65113ad661b4b3e378ce1267e0cf705b2edafd7e3cd2f98ffce40c8
generated_at: 2026-12-14T16:12:50.541244+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/email.worker.test.ts

## Purpose
Unit tests for `handleEmailJob`, the email queue consumer in `email.worker.ts`. The worker has three outcomes: resolve `true` (ack), resolve `false` (nack without requeue, so dead-lettered), or reject (nack with requeue). The tests guard the line between the last two. Malformed payloads that can never become valid are refused, while transient failures such as SMTP errors are allowed to reject so the broker redelivers. SMTP is mocked, so the tests cover the decision and not the delivery. PDF generation is tested elsewhere (`pdf.test.ts`).

## Key elements
- **`mockedMailer`**: typed handle on the mocked `sendTemplatedEmail`, whose module is replaced with a Jest mock factory.
- **`beforeEach` / `afterAll`**: clear all mocks and stub `logger.warn` and `logger.error`. Spies are restored after the whole file.
- **Queue re-export test**: asserts `EMAIL_QUEUE` re-exported from the worker is identical (`toBe`) to the one from `queue.ts`.
- **`handleEmailJob` tests**:
  - A valid job resolves `true` and calls the mailer with `(job.request, 'welcome', { name: 'Ada' })`. `data` is forwarded untouched.
  - Absent `data` defaults to `{}`, not `undefined`.
  - A table-driven `it.each` of malformed jobs resolves `false`, never calls the mailer, and logs a warning. The cases are an empty recipient, no request, no template name, `{}`, `null` and `undefined`.
  - A refused job logs only `{ message: 'Invalid email job payload, discarding.', templateName }`, with no other payload data.
  - A mailer rejection propagates (`rejects.toThrow('SMTP refused')`) instead of resolving `false`, and `logger.error` is called with an object containing the `error`.

## Relationships
- **`email.worker.ts`**: the subject under test (`handleEmailJob`, and its re-exported `EMAIL_QUEUE`).
- **`mailer.ts`**: `sendTemplatedEmail` is fully mocked. Tests assert the arguments it receives.
- **`queue.ts`**: supplies the canonical `EMAIL_QUEUE`, which the re-export test compares against.
- **`logger.ts`**: `warn` and `error` are spied on to verify what is logged on refusal and on failure.
- **`tests/support/stub.ts`**: `asStub` builds the typed job fixture.

## Notes
- Answering `false` on an SMTP failure would dead-letter the email permanently, for example a password reset. That is why the failure test requires a rejection.
- The producer resolves the template data's copy before publishing, so the worker must not re-resolve it. Doing so would render in the worker's language and not the requester's.
- Malformed payloads are cast to the job type to simulate what an older producer or a hand-published message could deliver.
