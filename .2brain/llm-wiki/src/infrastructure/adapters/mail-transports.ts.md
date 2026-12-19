---
source: src/infrastructure/adapters/mail-transports.ts
source_sha256: 29ebbe0bf3a88466514786de36d43d496f6140b29ebd3132a2f1c909d8aca71c
context_sha256: 47a303af96abfcea6082f6dcc4013d55f60547141498f8cc2c5a6a7c48791af1
generated_at: 2026-12-19T10:56:38.069538+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/mail-transports.ts

## Purpose
The mail transport registry: it decides how an email leaves the process, selected by `NODE_MAIL_TRANSPORT`. Production registers only `smtp`. Pretend transports (`log`, which renders and drops, and `outbox`, which keeps mail in memory) are test doubles that live in `scenarios/support/doubles/` and are registered by the development doubles and by jest. The file is deliberately light: it imports no `nodemailer` or `ejs` at runtime, because the jest setup and the development doubles load it before the application.

## Key elements
- `OutgoingMail`: what a transport receives. It holds `request` (the caller's envelope), `templateName` (`<module>.<template>`), `data` (the translated template variables), and a lazy `render()` that produces the nodemailer `SendMailOptions`. A transport that records only the name and data never calls `render`, so no render happens.
- `MailTransportAdapter`: the transport contract.
  - `delivers(mail: MailConfig)` says whether mail sent through the transport reaches a real inbox. It takes the parsed mail slice so a boot check can judge an environment it was handed.
  - `send(mail)` hands off one message and resolves to a `SentMessageInfo` or `undefined`.
- `smtpTransport` (private): `delivers` is true when `NODE_SMTP_HOST` is set. `send` dynamically imports `./smtp-transport` and calls `sendBySmtp`, so nodemailer loads on first use.
- `DEVELOPMENT_TRANSPORTS`: the names `['log', 'outbox']`. They are names only, used so a refusal outside `NODE_ENV=development` can explain why `log` is unavailable. A test keeps this list equal to what `registerDoubles` registers.
- `registerMailTransport(name, transport)`: adds a transport, or overrides one in a test.
- `resolveMailTransport()`: returns the transport named by `mailConfig().NODE_MAIL_TRANSPORT`, resolved on every send. It uses `requireProvider` and throws for an unknown name.
- `mailDelivers(mail)`: returns the named transport's `delivers` answer for a mail slice. It returns `false` for an `undefined` slice or an unknown transport name.
- `mailTransportProbe`: a boot probe, built with `defineProbe('mail-transport', resolveMailTransport)`, that catches a bad transport name at boot.

## Relationships
- `./config` (`mailConfig`, `MailConfig`): supplies the selected transport name and the SMTP host. `mailConfig().NODE_MAIL_TRANSPORT` drives resolution.
- `./smtp-transport`: lazily imported to provide `sendBySmtp`.
- `@infrastructure/runtime/provider-registry`: provides `createSharedProviderRegistry` and `requireProvider`.
  - The registry is shared across module instances, so a double registered at boot survives a module reset.
  - `smtp` is the only built-in entry.
- `@infrastructure/config/define`: provides `defineProbe`.
- `./mailer`: the consuming sender, which hands `OutgoingMail` to the resolved transport. The `mailer-transport.test.ts` unit test exercises that path.
- `scenarios/support/doubles/` (`mail-log.ts`, `mail-outbox.ts`, `register.ts`): implement the `log` and `outbox` transports and register them through `registerMailTransport`. `tests/unit/scenarios/doubles-registry.test.ts` covers that registry.
- `src/modules/account/two-factor/methods/email.ts`: asks `mailDelivers` whether mail reaches an inbox, instead of comparing the transport to a name.
- `src/app/config.ts`: related through the dependency graph. The boot checks use `mailDelivers` and the probe.
- `@types` (`EmailJobPayload`): supplies the type of `request`.
- `docs/understand/email-and-rendering.md`: the related documentation page.

## Notes
- An unknown `NODE_MAIL_TRANSPORT` throws rather than falling back to `smtp`, so a typo cannot cause real mail to be sent. The dev-only names `log` and `outbox` get an error saying they load only under `NODE_ENV=development`.
- The probe has a "shape-less" slice because the resolver imports the config, so the config cannot import the resolver.
- Keep `nodemailer` and `ejs` out of this file's runtime imports. The existing imports are type-only.
