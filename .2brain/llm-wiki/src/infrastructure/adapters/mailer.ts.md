---
source: src/infrastructure/adapters/mailer.ts
source_sha256: a7ae80fe4f2da8a791f7eed36d8b50b20be060490080803ba6fbdca3a85560fe
context_sha256: 3283a80b8707b952f5edd9e0dcbc45c4b9ae3e0c6745531e7a7e033d83ac9d40
generated_at: 2026-12-14T10:50:57.665898+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/mailer.ts

## Purpose
The mail adapter: it renders EJS email templates and delivers them through the configured mail transport. Delivery is either inline or via the job queue. Controllers and modules call it instead of touching `ejs` or `nodemailer` directly.

## Key elements
- **`sendTemplatedEmail(request, templateName, data)`**: sends synchronously inside an `email.send` OTel span. It resolves the transport with `resolveMailTransport`, then calls `transport.send({ request, templateName, data, render })`. It logs `messageId` when the transport returns an info object. It has no `.catch`, so rejections propagate to `withSpan` and to the caller or the worker's nack path. An unknown `NODE_MAIL_TRANSPORT` rejects.
- **`enqueueEmail(request, templateName, data, { urgent })`**: the function controllers should call. It calls `dispatchJob<EmailJobPayload>` on `EMAIL_QUEUE`, or on `EMAIL_URGENT_QUEUE` when `urgent` is set. If the outcome is `inline` (no broker configured), it calls `sendTemplatedEmail`. Otherwise it logs at debug level, distinguishing `held` from queued. The doc comment says it never rejects: failures are logged and resolved. The file view cuts off before the end of this function.
- **`renderMessage`** (internal): renders the template with `ejs.renderFile` and builds the `SendMailOptions` envelope.
- **`EmailContent`** (interface): the `{ template, subject, data }` shape that a module's `emails.ts` returns and a controller hands to `enqueueEmail`. `template` is named `<module>.<template>` and has no extension.
- **Re-exports** from `template-registry`: `registerTemplateDirectories`, `templateFile`, `registeredTemplateNames`.

## Relationships
- **`src/infrastructure/adapters/template-registry.ts`**: provides `templateFile`, which maps a template name to a path, and is re-exported so other callers can import from this file. It is a separate leaf module with no `ejs` or `nodemailer` import.
- **`src/infrastructure/adapters/mail-transports.ts`**: `resolveMailTransport` picks the transport that does the actual sending. This file passes it a `render` callback.
- **`src/infrastructure/adapters/queue.ts`**: supplies `EMAIL_QUEUE` and `EMAIL_URGENT_QUEUE`. The names live in the adapter so producer and consumer agree, and so `infrastructure` does not import application code.
- **`src/infrastructure/adapters/job-dispatch.ts`**: `dispatchJob` decides between inline, held and queued.
- **`src/infrastructure/adapters/email.worker.ts`**: the queue consumer for the `EmailJobPayload` type used here.
- **`src/infrastructure/adapters/config.ts`**: `mailConfig()` provides `NODE_SMTP_SENDER` and `NODE_MAIL_TRANSPORT`. `supportEmail()` provides the default reply-to.
- **`src/infrastructure/adapters/logger.ts`** and **`src/infrastructure/observability/tracer.ts`** (`withSpan`): logging and tracing.
- **Other graph neighbors**: `src/modules/account/emails.ts`, `src/modules/account/services/mail.ts`, `src/modules/account/services/reap-inactive.ts`, `src/app/boot-rendering.ts`, and the account contract tests (`src/modules/account/tests/contract/api.contract.test.ts` and `lifecycle.contract.test.ts`). The design is documented in `docs/understand/defences/email.md`.

## Notes
- **Named-field envelope**: the message is built from named fields and never spreads the job's request. A forged job cannot inject `from`, `cc`, `bcc`, `headers`, `envelope` and similar. `from` is always the configured sender.
- **Reply-To**: defaults to `supportEmail()` unless `noReplyTo` is set or `replyTo` is supplied. `messageId`, `inReplyTo` and `references` (set to the same value as `inReplyTo`) are included only when present.
- **HTML override**: a producer-supplied `request.html` wins over the rendered template.
- **Doc-comment mismatch**: the `sendTemplatedEmail` JSDoc says values in `request` override `from` and `html`. In the code, `from` is always the configured sender, and only `html` can be overridden.
- **No locale lookup**: `data` is the whole render context. Producers translate every string up front, so the worker needs no locale knowledge.
- **Template includes**: `root: process.cwd()` makes root-relative includes such as `/shared/templates/layouts/...` resolve correctly from any module's template folder.
- **Serializable payload**: the queued payload must survive `JSON.stringify`. Streams, Buffers and functions will not.
- **Trace attributes**: span attributes carry the transport name (`ATTR_MESSAGING_SYSTEM`) and template name, and never the recipient, because trace backends do no redaction.
- **Queue and contract typing**: `EmailJobPayload` is the generated AsyncAPI contract type, which forbids extra `request` fields.
