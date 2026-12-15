---
source: tests/unit/infrastructure/adapters/logger.test.ts
source_sha256: e1e2c448e579aa4bcca2405faf8f6bc95108c548f22d496811c6a4b4c504f623
context_sha256: 213322d8bf4d109531da472129fa10bb5134e591f70c43b03d962f8262456cc0
generated_at: 2026-12-14T16:15:03.409161+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/logger.test.ts

## Purpose
Unit tests for `src/infrastructure/adapters/logger.ts`, the shared logging boilerplate whose job is to keep credentials and personal data out of log aggregators. The file's header says it was written to kill mutation-testing survivors in three areas: the production stack-trace guard, the winston format that wires redaction into the pipeline, and two documented invariants (redaction never mutates its input; the format returns the same object identity winston passed in).

## Key elements
- **`describe('redactSensitiveFields')`** covers:
  - Primitives pass through unchanged.
  - Password, token, authorization and cookie fields are redacted to `[REDACTED]`.
  - Matching is case-insensitive and works across camelCase and kebab-case (`refreshToken`, `x-api-key`, `xApiKey`).
  - API-specific contract names are redacted (`passwordConfirm`, `newSecret`, `antibot-challenge-token`).
  - Nesting and arrays are handled.
  - Cycles become `'[Circular]'`, while an object shared by two routes is kept as-is.
  - Nested `Error`s are serialised rather than logged as `{}`.
- **`describe('serializeError')`** covers:
  - Name and message extraction.
  - Custom error names.
  - Non-Error values wrapped as `{ raw }`.
  - `cause` preserved.
- **`describe('serializeError — what a message may quote')`** covers:
  - A Mongo duplicate-key error keeps its name, code and stack but drops its message, because the message quotes the email.
  - A nodemailer error keeps its codes but loses the SMTP `response`, and its message is trimmed to `Mail command failed`.
  - Nested causes and errors inside lists are scrubbed.
  - Emails in other error messages are replaced with `correlationDigest(EMAIL)`.
  - `NODE_LOG_PERSONAL_FIELDS` of `plain` leaves the address readable, and `redact` swaps it for `[REDACTED]`.
- **`describe('serializeError — the production stack guard')`** covers:
  - The stack is included only when `NODE_ENV` is `development` or `test`.
  - It is omitted for `production`, `staging`, empty and undefined values.
  - Name and message are still reported in production.
  - No separate `frame` field is added.
- **`errorAt(...frames)`** is a helper that builds an `Error` with a synthetic stack, so tests don't depend on where the error was created.
- **`describe('serializeError, where it was thrown')`** starts near the end of the visible content, with an `APP` path based on `process.cwd()`.
- The imports also bring in `PERSONAL_FIELDS`, `redactFormat`, `semanticNamesFormat`, `traceContextFormat`, `resolveLogLevel`, `resolveConsoleFormat` and `resolvePersonalFieldMode`, plus `fast-check`, `winston`, `Writable`, `cookieData` and OpenTelemetry `trace`, `Span` and `SpanContext`. The parts of the file I can see don't use them.

## Relationships
- **`src/infrastructure/adapters/logger.ts`** is the unit under test. It supplies the redaction, error-serialisation, format and `resolve*` exports.
- **`src/infrastructure/adapters/log-scrub.ts`** supplies `SENSITIVE_FIELDS` and `SENSITIVE_KEY_FRAGMENTS`. They are imported, but the visible tests don't use them.
- **`src/infrastructure/security/pseudonymise.ts`** supplies `correlationDigest`. The tests use it to compute the expected masked form of an email in an error message.
- **`tests/support/environment.ts`** supplies `setEnvironment`, imported as `@tests/environment`. It sets `NODE_ENV` and `NODE_LOG_PERSONAL_FIELDS` per test.
- **`tests/support/stub.ts`** supplies `asStub`, imported as `@tests/stub`. The visible tests don't use it.

## Notes
- Several tests rely on `setEnvironment` to switch `NODE_ENV` and `NODE_LOG_PERSONAL_FIELDS`. Cases that don't set them depend on whatever default the test setup provides.
- Personal fields such as `email` are hashed rather than left plain. The nested-redaction test uses `username` to avoid that behaviour.
- In `serializeError`, the message is dropped for database errors, while any other error's message has email addresses masked.
