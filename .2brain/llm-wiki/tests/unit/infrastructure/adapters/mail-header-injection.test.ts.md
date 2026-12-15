---
source: tests/unit/infrastructure/adapters/mail-header-injection.test.ts
source_sha256: 1d7d20eec27e0adc6dbbf4991d35f8bf1ea774484088282d7614614141b7fdc9
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:15:08.613788+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/mail-header-injection.test.ts

## Purpose

A unit "learning test" that verifies the real `nodemailer` library neutralises header injection through a subject line. The contact form passes a visitor's subject as a plain string and does no stripping of its own, so nodemailer is the only defence. If a dependency bump changes that behaviour, this test fails. It references `docs/understand/defences/email.md#mail-this-app-sends`.

## Key elements

- `transport()`: builds a real nodemailer transport with `streamTransport: true`, `buffer: true` and `newline: 'unix'`. It renders the raw RFC 5322 message in memory and sends nothing.
- `headerLinesOf(raw)`: returns the header block as an array of lines, taking everything before the first blank line (`\n\n`).
- Test `a subject carrying a line break, through the real nodemailer`: sends a message with the subject `'hi\r\nBcc: x@evil.test'`. It then asserts that:
  - exactly one `Subject:` header line exists (case-insensitive match);
  - no `Bcc:` header line exists.

## Relationships

None. The file has no graph neighbours. It imports only `createTransport` from the third-party `nodemailer` package and does not import any application code.

## Notes

- Nothing in the app is mocked. The test exercises the real nodemailer.
- `sent.message` is only treated as a `Buffer` when `buffer: true` is set. If it isn't a `Buffer`, the headers become an empty string, no Subject line is found, and the test fails.
- The test uses `newline: 'unix'` so the header block can be split on `\n\n`.
- The `describe`/`it`/`expect` globals are not imported, so they come from the test runner's global setup.
