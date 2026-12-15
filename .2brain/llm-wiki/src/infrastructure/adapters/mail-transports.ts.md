---
source: src/infrastructure/adapters/mail-transports.ts
source_sha256: 29ebbe0bf3a88466514786de36d43d496f6140b29ebd3132a2f1c909d8aca71c
context_sha256: f5b25afaf5c9bf4216769904fa62bcf6b457473cb92169ea6830ab6a5807a263
generated_at: 2026-12-14T10:50:36.931152+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/mail-transports.ts

## Purpose
The mail transport registry: decides how an email leaves the process, selected by `NODE_MAIL_TRANSPORT`. Production registers only `smtp`. Pretend transports (`log`, `outbox`) are test doubles that live in `scenarios/support/doubles/` and are registered by the development doubles and by jest. The file is deliberately light (no `nodemailer` or `ejs` imports at runtime) because jest setup and the development doubles load it before the application.

## Key elements
- `OutgoingMail`: what a transport is handed: the caller's `request` envelope, `templateName` (`<module>.<template>`), translated `data`, and a lazy `render()` that produces nodemailer `SendMailOptions`. A recording transport can skip `render` so no rendering happens.
- `MailTransportAdapter`: the transport contract.
  - `delivers(mail: MailConfig)` reports whether mail reaches a real inbox.
  - `send(mail)` hands off one message and returns an optional receipt.
- `smtpTransport` (private): `delivers` is true when `NODE_SMTP_HOST` is set. `send` dynamically imports `./smtp-transport` and calls `sendBySmtp`, so nodemailer loads on first send.
- `DEVELOPMENT_TRANSPORTS`: the names `['log', 'outbox']`. They are used only so a refusal outside `NODE_ENV=development` can say why they are unavailable.
- `registerMailTransport(name, transport)`: adds or overrides a transport.
- `resolveMailTransport()`: returns the transport named by `NODE_MAIL_TRANSPORT` (default `smtp`), resolved on every send. It throws on an unknown name instead of falling back to `smtp`.
- `mailDelivers(mail)`: whether a parsed mail slice sends to a real inbox. It returns `false` for an `undefined` slice or an unknown transport name.
- `mailTransportProbe`: a boot probe (`defineProbe('mail-transport', resolveMailTransport)`) that catches a typo at boot rather than on the first email.

## Relationships
- `scenarios/support/doubles/register.ts` registers the `log` and `outbox` transports through `registerMailTransport`. The implementations are in `mail-log.ts` and `mail-outbox.ts` in the same directory. `tests/unit/scenarios/doubles-registry.test.ts` keeps `DEVELOPMENT_TRANSPORTS` equal to what `registerDoubles` registers.
- `./config` supplies `mailConfig` and the `MailConfig` type. `mailConfig().NODE_MAIL_TRANSPORT` is read at resolve time.
- `./smtp-transport` provides `sendBySmtp`, loaded lazily.
- `@infrastructure/runtime/provider-registry` supplies `createSharedProviderRegistry` and `requireProvider`.
- `@infrastructure/config/define` supplies `defineProbe`.
- `@types` supplies `EmailJobPayload`.
- `src/modules/account/two-factor/methods/email.ts` uses `delivers` to ask whether a mailed code can reach a person.
- `src/app/config.ts`, `src/infrastructure/adapters/mailer.ts` and `tests/unit/infrastructure/adapters/mailer-transport.test.ts` are related neighbors.

## Notes
- The registry is shared across module instances, so a double registered at boot survives a module reset.
- An unknown transport throws rather than defaulting to `smtp`. A typo would otherwise send real mail.
- `mailTransportProbe` takes no shape (the file says "shape-less"). The resolver imports the config, so the config cannot import the resolver.
- `mailDelivers` takes the slice as an argument because boot checks may judge an environment other than the store's (`mailConfig.readIn`).
