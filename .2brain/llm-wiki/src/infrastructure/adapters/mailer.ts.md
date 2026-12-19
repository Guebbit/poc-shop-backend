---
source: src/infrastructure/adapters/mailer.ts
source_sha256: a7ae80fe4f2da8a791f7eed36d8b50b20be060490080803ba6fbdca3a85560fe
context_sha256: f8f74e1aecf93d6cfb1e1bfb9f25df85a9285ba72e24009ebecdb5255b08048a
generated_at: 2026-12-19T10:56:59.092811+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/mailer.ts

## Purpose
The email adapter. It renders EJS templates into a complete nodemailer message and delivers it through the configured named transport. It can also route the job through the queue so request paths don't wait on SMTP. Its pipeline is described in `docs/understand/email-and-rendering.md#email-pipeline`.

## Key elements
- **`sendTemplatedEmail(request, templateName, data)`**: sends synchronously inside an `email.send` OTel span.
  - The span carries `messaging.system` (the configured transport name) and `email.template`. It never carries the recipient.
  - It resolves the transport with `resolveMailTransport` inside a promise chain, so an unknown transport name surfaces as a rejection rather than a sync throw.
  - It calls `transport.send({ request, templateName, data, render })`.
  - It logs the `messageId` if the transport returns one.
  - It has no `.catch`, so rejections propagate to `withSpan` and the caller.
- **`enqueueEmail(request, templateName, data, { urgent })`**: the function controllers should call.
  - It calls `dispatchJob<EmailJobPayload>` with `EMAIL_QUEUE`, or `EMAIL_URGENT_QUEUE` when `urgent` is set.
  - If the outcome is `inline` (no broker configured), it calls `sendTemplatedEmail` directly.
  - Otherwise it logs a debug message, distinguishing the `held` outcome.
  - Per its doc comment it never rejects: failures are logged and resolved.
  - The queue carries the template name and data, not rendered HTML, so rendering happens on the consumer side.
- **`EmailContent`** (interface): `{ template, subject, data }`. This is what a module's `emails.ts` returns and a controller passes to `enqueueEmail`. `template` is `<module>.<template>` with no extension.
- **`renderMessage` (internal)**: builds the `SendMailOptions` from named fields only. It renders the template with `ejs.renderFile(templateFile(name), { ...data }, { root: process.cwd() })`.
- **Re-exports** from `template-registry`: `registerTemplateDirectories`, `templateFile` and `registeredTemplateNames`.

## Relationships
- **`src/infrastructure/adapters/template-registry.ts`**: provides `templateFile`, which turns a template name into a path. The mailer re-exports its API so other callers keep importing from this file.
- **`src/infrastructure/adapters/mail-transports.ts`**: `resolveMailTransport` picks the transport that does the sending. The mailer passes it a `render` callback.
- **`src/infrastructure/adapters/config.ts`**: `mailConfig()` supplies `NODE_SMTP_SENDER` and `NODE_MAIL_TRANSPORT`. `supportEmail()` supplies the default reply-to.
- **`src/infrastructure/adapters/queue.ts`**: supplies the `EMAIL_QUEUE` and `EMAIL_URGENT_QUEUE` names.
- **`src/infrastructure/adapters/job-dispatch.ts`**: `dispatchJob` publishes the job and reports the outcome.
- **`src/infrastructure/adapters/email.worker.ts`**: the consumer side of these queues. It shares the `EmailJobPayload` type. This excerpt doesn't show how it calls back into the mailer.
- **`src/infrastructure/adapters/logger.ts`**: used for the sent-message and enqueue logs.
- **`src/infrastructure/observability/tracer.ts`**: `withSpan` wraps the send.
- **`docs/understand/email-and-rendering.md`**: documents the email pipeline this file implements.
- **Other neighbors**: `src/modules/account/emails.ts`, `src/modules/account/services/mail.ts` and `src/modules/account/services/reap-inactive.ts` are in the account module and are likely callers or consumers of this file's API. `src/app/boot-rendering.ts` is also a neighbor. The excerpt doesn't show how any of them uses this file.

## Notes
- **Sender and headers:** the message is built from named fields only, never by spreading the job's request. A forged job therefore can't inject `from`, `cc`, `bcc`, `headers` or `envelope`. `from` is always the configured sender.
- **Reply-To:** `replyTo` defaults to the support address. `noReplyTo` omits it. `messageId`, `inReplyTo` and `references` are included only when supplied.
- **HTML:** `request.html` wins over the rendered template when present.
- **Translation:** `data` is the whole render context. Producers translate every string before sending, so the renderer and worker need no locale knowledge.
- **EJS includes:** `root: process.cwd()` makes root-relative includes such as `/shared/templates/layouts/...` resolve correctly.
- **JSON round trip:** the payload must survive `JSON.stringify`, so streams, Buffers and functions in `request` won't work.
- **Contract type:** `request` is typed from the generated AsyncAPI contract. The contract uses `additionalProperties: false`, so widening the type locally would permit fields the contract forbids.
- **Urgent mail:** it goes to its own queue (`worker.email.urgent`) with its own consumer, so ordinary mail never waits ahead of it. The flag does nothing on the inline path.
- **Import structure:** `template-registry` is a separate leaf module with no `ejs` or `nodemailer` import, and `tests/support/setup.ts` depends on that. Queue names live in the adapter layer because `infrastructure` may not import application code.
