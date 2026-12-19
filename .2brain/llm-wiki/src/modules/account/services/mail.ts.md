---
source: src/modules/account/services/mail.ts
source_sha256: dcefb183fec2e2cfecb055111982118df43f56271b8e320fc19025aa81de7125
context_sha256: a82e9ebc963aeb8b762e18a5fe6eb024b497044856888cf2a51c54c79be25035
generated_at: 2026-12-19T11:15:55.104517+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/mail.ts

## Purpose
A one-function module that is the account module's single entry point onto `enqueueEmail`. It exists for layering, not logic. The layer rule confines `enqueueEmail` calls to the service layer, and a lint ban covers controllers, repositories and models. The file is kept separate from the other services so `src/modules/account/two-factor/methods/email.ts`, which is not a service, can import it without pulling in an unrelated service's surface. The copy layer (template and translated strings) is a separate file, not this one.

## Key elements
- `sendAccountMail(to, mail, options = {})` queues one of the module's own mails.
  - `to` is the recipient address.
  - `mail` is an `EmailContent` (`template`, `subject`, `data`), the finished output of one of the copy layer's builders.
  - `options.urgent` sends the mail on a separate urgent queue. It is meant for mails a person is waiting on a screen for: verification link, reset link, two-factor code, export-ready link, deletion link. Ordinary mail is therefore never queued ahead of them.
  - It returns `Promise<void>` and never rejects, because `enqueueEmail` logs its own failures.
  - Internally it calls `enqueueEmail({ to, subject: mail.subject }, mail.template, mail.data, options)`.

## Relationships
- Wraps `enqueueEmail` and the `EmailContent` type from `src/infrastructure/adapters/mailer.ts`.
- Its neighbors in `src/modules/account/services/` are `account-deletion.ts`, `email-change.ts`, `export-job.ts`, `oauth.ts`, `password-reset-request.ts`, `password-reset.ts`, `password.ts`, `purge-deletions.ts`, `two-factor-outcomes.ts` and `verification.ts`. They sit next to this file in the dependency graph, and the file's doc comment names the verification, reset, export-ready and deletion links as `urgent` cases. The file's own content doesn't show which of them import it.
- `src/modules/account/two-factor/methods/email.ts` is the non-service caller the file was split out to serve.
- `src/modules/account/services/index.ts` is also a graph neighbor. This file's content doesn't show how it is exported.

## Notes
- Adding any new `enqueueEmail` call elsewhere in the account module would break the layer rule. Route it through this function.
- Mails default to the normal queue. Use `urgent` only for mails a user is actively waiting on.
- See `docs/understand/layers.md#layer-stack-inside-one-module` for the layer rule.
