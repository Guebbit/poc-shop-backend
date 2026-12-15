---
source: src/infrastructure/adapters/email.worker.ts
source_sha256: 6b2a5ac4c4447795ed91867581eb3e6a656fe04cc5b0082077ec89329a4b5c93
context_sha256: 0b245117ba6faf2f2bf4ad2957dab66204c19bdf4c92b25e8257a0b58af422d1
generated_at: 2026-12-14T10:47:29.727097+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/email.worker.ts

## Purpose
Queue consumer for email jobs. It takes one job published by `enqueueEmail` (in `src/infrastructure/adapters/mailer.ts`), renders the EJS template and sends it over SMTP via `sendTemplatedEmail`. `consumeFromQueue` wires it up when a broker is configured. It does no locale handling, because the producer already resolved every string before publishing.

## Key elements
- **`handleEmailJob(job: Partial<EmailJobPayload>): Promise<boolean>`**: processes a single job.
  - Resolves `false` if `job.request.to` or `job.templateName` is missing. It logs a warning with `templateName` and discards the job. The `false` is a permanent refusal that leads to dead-lettering.
  - Otherwise calls `sendTemplatedEmail(job.request, job.templateName, job.data ?? {})` and resolves `true` on success.
  - On a send failure it logs an error and rethrows, so the promise rejects.
- **`EMAIL_QUEUE`**: re-exported from `src/infrastructure/adapters/queue.ts`, which owns the queue name. It is exposed here for the worker registry.

## Relationships
- **`src/infrastructure/adapters/mailer.ts`**: provides `sendTemplatedEmail`, which does the rendering and sending. `enqueueEmail` in the same module is the producer counterpart.
- **`src/infrastructure/adapters/queue.ts`**: the source of `EMAIL_QUEUE`. `consumeFromQueue` is the consumer that calls the handler and applies the retry behavior described below.
- **`src/infrastructure/adapters/logger.ts`**: supplies the `logger` used for the warn and error logs.
- **`src/types/index.ts`**: supplies the `EmailJobPayload` type.
- **`src/app/workers.ts`**: the worker registry that uses `EMAIL_QUEUE` and this handler.
- **`tests/unit/infrastructure/adapters/email.worker.test.ts`**: unit tests for the handler.

## Notes
- The job type is `Partial<EmailJobPayload>`, not a strict type, because the payload comes from a broker and every field is unverified. The code also tolerates a null job, using `job?.`. Two eslint `no-unnecessary-condition` disables exist for this reason.
- Failure handling has two paths:
  - A `false` result means a permanent refusal, which is dead-lettered.
  - A rejection means the job is retried by `consumeFromQueue` through its TTL retry queue, not by an immediate requeue. The error is both logged and rethrown so that a repeatedly failing job stays visible.
- Missing `job.data` defaults to `{}`.
- The `Stryker disable` comments exclude the logger calls from mutation testing.
- See `docs/understand/email-and-rendering.md#email-pipeline` for the wider pipeline.
