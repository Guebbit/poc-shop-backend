---
source: src/modules/account/services/mail.ts
source_sha256: dcefb183fec2e2cfecb055111982118df43f56271b8e320fc19025aa81de7125
context_sha256: a82e9ebc963aeb8b762e18a5fe6eb024b497044856888cf2a51c54c79be25035
<<<<<<< HEAD
generated_at: 2026-12-14T11:38:23.376291+00:00
=======
generated_at: 2026-12-19T06:18:26.301896+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/mail.ts

## Purpose
<<<<<<< HEAD
The single service-layer entry point onto `enqueueEmail` for the account module's own mail. The layer rule bans `enqueueEmail` calls in controllers, repositories and models (enforced by lint), so account code goes through this file. It is deliberately a one-function file, so `src/modules/account/two-factor/methods/email.ts`, which isn't a service, can use it without importing a whole service's unrelated surface. It holds no template or copy logic. That lives in the account module's separate email copy layer (the template and translated strings), one directory above this file.

## Key elements
- `sendAccountMail(to, mail, options = {})` is the only export. It returns `Promise<void>` and calls `enqueueEmail({ to, subject: mail.subject }, mail.template, mail.data, options)`.
  - `to` is the recipient address.
  - `mail` is an `EmailContent` (template, subject, data) built by one of the builders in the email copy layer.
  - `options.urgent` sends the mail on the urgent queue. The default is the normal queue.

## Relationships
- Wraps `enqueueEmail` and the `EmailContent` type from `src/infrastructure/adapters/mailer.ts`.
- Consumed by the account services listed as neighbors: `account-deletion`, `email-change`, `export-job`, `oauth`, `password-reset-request`, `password-reset`, `password`, `purge-deletions`, `two-factor-outcomes` and `verification`.
- Also consumed by `src/modules/account/two-factor/methods/email.ts`, which is not a service.
- `src/modules/account/services/index.ts` sits alongside it in the services directory. This file doesn't show how it is exported there.

## Notes
- It never rejects, because `enqueueEmail` logs its own failures. Callers don't need error handling around it.
- Use `urgent` only for mail a person is actively waiting on: verification links, reset links, two-factor codes, the export-ready link and the deletion link. Urgent mail has its own queue, so ordinary mail never waits ahead of it.
=======
The single service-layer entry point onto `enqueueEmail` for the account module's mail. The layer rule keeps every `enqueueEmail` call in the service layer (lint-banned in controllers, repositories and models). The file is deliberately a one-function module rather than part of an existing service, so that `src/modules/account/two-factor/methods/email.ts`, which isn't a service, can use it without importing an unrelated service's surface. Template and translated strings live in `src/modules/account/emails.ts`, not here.

## Key elements
- `sendAccountMail(to, mail, options?)`: queues one email.
  - `to` is the recipient address.
  - `mail` is an `EmailContent` (template, subject, data) from one of `src/modules/account/emails.ts`'s builders.
  - `options.urgent` sends on the urgent queue. It defaults to normal.
  - It calls `enqueueEmail({ to, subject: mail.subject }, mail.template, mail.data, options)` and returns `Promise<void>`.
  - It never rejects, because `enqueueEmail` logs its own failures.

## Relationships
- **`src/infrastructure/adapters/mailer.ts`**: provides `enqueueEmail` and the `EmailContent` type, which this file wraps.
- **`src/modules/account/two-factor/methods/email.ts`**: a named consumer, and the reason the file is standalone.
- **Sibling services** (`account-deletion`, `email-change`, `export-job`, `oauth`, `password-reset-request`, `password-reset`, `password`, `purge-deletions`, `two-factor-outcomes`, `verification`) sit next to it in the services directory and are its neighbors in the dependency graph. The doc comment names the urgent mail types: verification link, reset link, two-factor code, export-ready link and deletion link.
- **`index.ts`** is in the same services directory and is a graph neighbor.

## Notes
- Use `urgent: true` only for mail a person is actively waiting on. Urgent mail has its own queue so ordinary mail never delays it.
- Callers should build the content with `src/modules/account/emails.ts` and not assemble templates here.
>>>>>>> core
- See `docs/understand/layers.md#layer-stack-inside-one-module` for the layer rule.
