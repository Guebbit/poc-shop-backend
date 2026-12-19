---
source: tests/unit/infrastructure/adapters/mailer-dispatch.test.ts
source_sha256: ad78d70be1ffcae6e898b13ca1ecd714ad7da5567f25fb05a81afa006ea12dd3
context_sha256: 043c24ba19145a550234504de2bd408fd2f285cf376c41b09c056d7b2d9fdbea
generated_at: 2026-12-19T12:43:50.464666+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/mailer-dispatch.test.ts

## Purpose
Unit tests for `enqueueEmail` in `src/infrastructure/adapters/mailer.ts`. They check what the mailer does with the answer from `dispatchJob` (`published`, `held` or `inline`) and which queue it names. `enqueueEmail` resolves `void` on every path, so callers can't tell a queued email from a lost one. These tests are the only guard against that. The file is tagged `// requires-module: account`.

## Key elements
- **`sendMailMock`**: replaces the nodemailer transport's `sendMail`. It resolves `{ messageId: 'smtp-1' }` and is reset in `beforeEach`.
- **`dispatchJobMock`**: replaces `dispatchJob` from `@infrastructure/adapters/job-dispatch`. Each case sets its outcome.
- **Queue mock**: `@infrastructure/adapters/queue` is mocked with `EMAIL_QUEUE = 'worker.email.send'` and `EMAIL_URGENT_QUEUE = 'worker.email.urgent'`.
- **`loggerMock`**: exposed through getters on the mocked `@infrastructure/adapters/logger`, as both `logger` and `auditLogger`.
- **`REQUEST`, `TEMPLATE`, `DATA`**: fixtures. The template is `account.reset-request`. `DATA` holds every variable the template interpolates.
- **Path 1 (`published` / `held`)**:
  - The job is published once.
  - Nothing is sent inline, which prevents duplicate delivery.
  - The default queue is `worker.email.send`. `{ urgent: true }` selects `worker.email.urgent`.
  - The payload carries `templateName` and `data` equal to the caller's `DATA`, with no `html`.
  - The enqueue is logged at debug, not info.
- **Path 2 (`inline`)**:
  - The dispatcher is still called.
  - The email is sent via SMTP.
  - No debug log is written.
  - The call resolves `undefined`.
  - If the SMTP send rejects, the error is logged with `template` and `email`, and the call still resolves.
- **Rejecting dispatch**: when `dispatchJob` rejects, the call logs the error and resolves. It does not fall back to an inline send.
- **Mutual exclusivity**: an `it.each` table over `published`, `held` and `inline` asserts that exactly one delivery path is taken.

## Relationships
- **`src/infrastructure/adapters/mailer.ts`**: the module under test. It is imported after the mocks are declared. Rendering is real (EJS templates), and only the SMTP transport, dispatcher, queue constants and logger are mocked.
- **`src/types/index.ts`**: supplies the `EmailJobPayload` type (via `@types`). `REQUEST` is typed from `EmailJobPayload['request']`.
- **`src/modules/payments/tests/integration/webhook-rate-limit.test.ts`**: no interaction is visible in this file.

## Notes
- The logger mock uses getters on purpose. `jest.mock` factories run when the module is first required. Under swc, imports are hoisted above the `const loggerMock`, so a plain `logger: loggerMock` would throw `Cannot access 'loggerMock' before initialization`. A getter runs on property access instead, which is safe under either transform.
- Since `enqueueEmail` has no `isQueueEnabled()` pre-check, it always calls `dispatchJob`. Comments say the three `dispatchJob` outcomes and the dispatcher's no-broker behaviour are covered in `job-dispatch.test.ts` and `queue.test.ts`, so this file does not duplicate them.
- Inline paths render the template for real. A missing template variable therefore raises an EJS `ReferenceError`, not a blank line.
- Callers use `void enqueueEmail(...)`. The catch on the rejecting-dispatch path stops an `unhandledRejection`.
