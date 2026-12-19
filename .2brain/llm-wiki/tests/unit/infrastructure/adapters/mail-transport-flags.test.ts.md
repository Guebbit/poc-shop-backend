---
source: tests/unit/infrastructure/adapters/mail-transport-flags.test.ts
source_sha256: 5d67fb643fb5007f2f2d10e6320e1fc8ed99199f2d12c9a625e17d7ec11ea0f4
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T12:43:34.405696+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/mail-transport-flags.test.ts

## Purpose
Unit test that checks, against the real `nodemailer`, that a transport created with file and URL access disabled refuses to read a file path or fetch a URL named in message data. The test's doc comment says `smtp-transport.ts` and the log double use the same two switches. The test builds a transport the same way and sends it messages that try both.

## Key elements
- `transport()`: a local factory that calls `createTransport({ jsonTransport: true, disableFileAccess: true, disableUrlAccess: true })`.
- Test "refuses an attachment that names a file path": sends an attachment with `path: '/etc/passwd'` and expects `sendMail` to reject with a message matching `/access rejected/i`.
- Test "refuses an attachment that names a URL": sends an attachment with `path: 'https://169.254.169.254/latest/meta-data/'` (a cloud metadata address) and expects the same rejection.
- Test "still sends an attachment carried as bytes": sends an attachment with `content: Buffer.from('hello')` and expects `sendMail` to resolve. This confirms the flags do not block inline content.

## Relationships
The file has no graph neighbors and imports only `createTransport` from `nodemailer`. It does not import any project code. It builds an equivalent transport by hand, so it checks the library's behavior with these flags and not the project's own adapter code.

## Notes
- `jsonTransport: true` means nothing is sent over a network.
- Because the test reconstructs the options itself, it won't catch changes to the flags in the project's own transport code. It only breaks if `nodemailer` changes how it handles these flags.
