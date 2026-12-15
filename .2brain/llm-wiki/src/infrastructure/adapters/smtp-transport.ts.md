---
source: src/infrastructure/adapters/smtp-transport.ts
source_sha256: 98d352ecdc107a5df588f006e367c743140a091e7fb2c9e8c84461345f6c69fc
context_sha256: a7b19d70651ac090532dc40e042c633a7e63f73980747a072613cace46afc35d
generated_at: 2026-12-14T10:52:44.105972+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/smtp-transport.ts

## Purpose
Implements the sender for the `smtp` mail transport: a nodemailer SMTP client that is built lazily on first use and then reused. It lives in its own file so that `./mail-transports` (loaded early by the jest setup and the development doubles) never imports nodemailer, which lets a test's own `jest.mock('nodemailer')` take effect.

## Key elements
- `sendBySmtp(mail: OutgoingMail): Promise<SentMessageInfo>`: calls `mail.render()`, then passes the finished message to the transporter's `sendMail`. Resolves with the SMTP server's receipt.
- `resetTransporter()`: clears the memoised transporter. It is a test seam, so a suite that changes the SMTP environment can get a fresh transporter without resetting the module registry.
- `getTransporter()` (internal): builds the nodemailer transporter from `mailConfig()` on first call and returns the cached instance afterwards. Because it is lazy, the environment is read when first needed, not at import.
- `SMTP_TIMEOUT_MS` (internal): 10 seconds, applied to `connectionTimeout`, `greetingTimeout` and `socketTimeout`.

## Relationships
- `./config`: `mailConfig()` supplies the `NODE_SMTP_*` values (`HOST`, `PORT`, `NAME`, `USER`, `PASS`, `REQUIRE_TLS`) used to build the transporter. The file's comments refer to `SMTP_COMPANIONS` in this module as the boot-time check that refuses a host without credentials.
- `./mail-transports`: supplies the `OutgoingMail` type (type-only import, so no runtime dependency). Per the file's own comment, `mail-transports` is deliberately kept free of a nodemailer import.
- `tests/unit/infrastructure/adapters/mailer-transport.test.ts`: the related unit test. `resetTransporter` exists for suites like this one, which vary the configuration.

## Notes
- `secure` is `port === 465` (implicit TLS). The port is compared as a number, so a zero-padded `0465` cannot be misread as "not 465" and open a plaintext connection.
- On any port other than 465, `requireTLS` follows `NODE_SMTP_REQUIRE_TLS`. When it is on, the send fails instead of continuing without STARTTLS, which guards against an attacker stripping the STARTTLS advertisement.
- `disableFileAccess` and `disableUrlAccess` are both `true`. A `path` or `href` in any attachment or part is refused, so message data cannot read local files or fetch URLs.
- Timeouts surface as thrown errors, so the job is retried like any other transient failure.
- Unset host, user, pass and name fall back to empty strings. The comments say boot validation rejects a host without credentials.
- The transporter is memoised in a module-level variable. Config changes after the first send have no effect until `resetTransporter()` is called.
