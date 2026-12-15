---
source: tests/unit/infrastructure/adapters/mailer-transport.test.ts
source_sha256: ce5baee19329c06f9e748dc109259327e8c7428f1dd47e03688e5b485072def2
context_sha256: 67bb0679bea6b94759bd7c15112f2424e2234ce06cb5433f902541f206645f3e
generated_at: 2026-12-14T16:16:34.713506+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/mailer-transport.test.ts

## Purpose
Unit tests for the SMTP transport configuration in `smtp-transport.ts` and for how `NODE_MAIL_TRANSPORT` selects a transport in `mail-transports.ts`. The suite normally runs on the `log` double, so this file reaches the production `smtp` branch by naming it explicitly, with `nodemailer` mocked so no socket is opened. It exists mainly to pin down a security decision: `secure` must be true only on port 465, since a wrong value either breaks connections or exposes SMTP AUTH credentials over an unencrypted channel.

## Key elements
- **`createTransportMock`**: a `jest.fn` standing in for `nodemailer.createTransport`. It captures the options object that the module passes in.
- **`transportOptions(environment)`**: test helper. It clears the mock, calls `resetTransporter()`, applies the environment via `setEnvironment`, and sends a throwaway `sendTemplatedEmail` (errors swallowed). It returns the first `createTransport` options. Because the transport is built lazily and memoised, a reset plus a send replaces `jest.resetModules()` and dynamic imports.
- **`SMTP_ENVIRONMENT`**: base env (`NODE_MAIL_TRANSPORT: 'smtp'`, `NODE_SMTP_HOST`) shared by the SMTP cases.
- **Test groups**
  - *Test environment*: the `log` transport yields `jsonTransport: true` with file and URL access disabled.
  - *File/URL access*: `disableFileAccess` and `disableUrlAccess` are true for SMTP.
  - *Timeouts*: connection, greeting and socket timeouts are all 10,000 ms.
  - *TLS mode by port*:
    - 465 gives `secure: true` and `requireTLS: false`.
    - 587 and any other port (25, 2525, 1025) give `secure: false` and `requireTLS: true`.
    - `NODE_SMTP_REQUIRE_TLS: 'false'` turns `requireTLS` off, for example for Mailpit on 1025.
    - With no port set, the default is 587 with `secure: false`.
  - *Credentials and identity*: `auth` is passed through. It falls back to `{ user: '', pass: '' }` when unset, and `name` (EHLO) falls back to `''`.
  - *`resolveMailTransport`*: `log` and `outbox` resolve to their doubles. An unknown value throws `Unknown NODE_MAIL_TRANSPORT: "carrier-pigeon". Allowed: smtp, ...`.
  - *`mailDelivers`*: a table-driven check of when a configuration counts as delivering to a person.
    - `smtp` with a non-blank host, an unset transport with a host, and `outbox` are true.
    - `log`, `smtp` without a host or with a blank host, an unregistered name, and an unparsed config slice are false.
    - Names are trimmed and case-insensitive.
    - `mailDelivers(undefined)` is false.

## Relationships
- **`smtp-transport.ts`**: the code under test. `resetTransporter()` clears the memoised transport between cases.
- **`mailer.ts`**: `sendTemplatedEmail` is the call that triggers transport creation.
- **`mail-transports.ts`**: provides `resolveMailTransport` and `mailDelivers`.
- **`config.ts`**: provides `mailConfig`, whose `readIn` builds the config slice passed to `mailDelivers`.
- **`scenarios/support/doubles/mail-log.ts`** and **`mail-outbox.ts`**: `logMailTransport` and `outboxMailTransport` are the expected results of resolving `log` and `outbox`.
- **`tests/support/environment.ts`** (imported as `@tests/environment`): supplies `setEnvironment` and `withoutEnvironmentInThisFile`, which clears the named variables so each case starts with the deployment saying nothing.

## Notes
- The file is tagged `// requires-module: account`.
- Production registers only `smtp`. The `log` and `outbox` transports are registered by the jest setup.
- The 587 and non-465 `requireTLS` tests guard against a STARTTLS-stripping attacker receiving AUTH credentials in cleartext. Defaulting to `requireTLS: true` is the safe default.
- Empty-string credential and EHLO fallbacks are deliberate: email is not a hard startup dependency, so failures surface at send time.
