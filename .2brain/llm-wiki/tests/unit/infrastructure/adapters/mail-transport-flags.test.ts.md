---
source: tests/unit/infrastructure/adapters/mail-transport-flags.test.ts
source_sha256: 5d67fb643fb5007f2f2d10e6320e1fc8ed99199f2d12c9a625e17d7ec11ea0f4
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:15:16.866411+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/mail-transport-flags.test.ts

## Purpose
Unit tests that check, against the real `nodemailer`, that a transport created with `disableFileAccess` and `disableUrlAccess` set cannot be made to read a local file or fetch a URL through message data. A comment in the file says the real transport code and the log double set these two switches. The tests build a transport the same way and send it messages that try both.

## Key elements
- `transport()`: local helper that returns `createTransport({ jsonTransport: true, disableFileAccess: true, disableUrlAccess: true })`. `jsonTransport` means no SMTP connection is made.
- Test: attachment with `path: '/etc/passwd'`. `sendMail` must reject with an error matching `/access rejected/i`.
- Test: attachment with `path: 'https://169.254.169.254/latest/meta-data/'` (a cloud metadata endpoint). `sendMail` must reject with `/access rejected/i`.
- Test: attachment with `content: Buffer.from('hello')`. `sendMail` must resolve, which shows that byte-carried attachments still work with the switches on.

## Relationships
No graph neighbors. The file imports only `createTransport` from `nodemailer`. It imports none of the code it describes and reproduces the option set by hand, so it will not notice if that code drifts from it.

## Notes
- The tests cover nodemailer's behavior with these options, not the adapter code. They guard against a regression in the library or a misunderstanding of the flags.
- The file path and URL in the tests are never actually read or fetched. The point is that they are rejected.
