---
source: tests/integration/auth-hardening.test.ts
source_sha256: c5c083fbb01bcfab604c1d6200323170d2ad3b336e272c25a710658ac0b91769
context_sha256: 15740fdfebfb17d3fd65a909f5163e5d04513f8a61c80c550ddf6f1913de0f25
generated_at: 2026-12-14T15:33:45.933801+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/auth-hardening.test.ts

## Purpose
Root-level integration suite for the global Express error handler, `handleUncaughtError`. It checks over real HTTP (supertest) that uncaught throws and body-parser rejections come back as sanitized, translated error responses. It lives at the root because every module's errors pass through this handler. Credential-endpoint rate limiting and the antibot challenge gate are explicitly out of scope. They are tested in the sign-in module.

## Key elements
- `answerFor(thrown)` is a helper that mounts a route which throws the given value, attaches `handleUncaughtError`, and returns the supertest response for `GET /boom`. It goes through a real route so Express's own routing of synchronous throws to the handler is also tested.
- `describe('the 500 handler')` holds all the tests:
  - An unexpected error returns 500. Secrets in the message (`hunter2`, `internal-db`) must not appear in the body. The body must still carry code `INTERNAL_SERVER_ERROR` and a non-empty message.
  - A genuine oversized body is produced with `express.json({ limit: '100b' })`. It must return 413 with code `CONTENT_TOO_LARGE`.
  - An error with `status: 400, expose: false` is ignored, and the response is 500.
  - An error with `status: 503, expose: true` is also answered with 500 and leaks no message text.
  - A parameterized (`it.each`) multer test covers `MulterError` codes. `LIMIT_FILE_SIZE` and `LIMIT_FIELD_VALUE` give 413, and `LIMIT_FILE_COUNT` gives 400. The body is `errors: [{ code, message: t('generic.error-upload-refused'), details: { field: 'avatar' } }]`.
  - A `MulterError` with no field produces no `details` key.

## Relationships
- `@app/error-handling` (`src/app/error-handling.ts`): supplies `handleUncaughtError`, the only unit under test.
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`): supplies `t`, which the multer tests use to compute the expected translated message. The i18n context module (`src/infrastructure/i18n/context.ts`) is a neighbor, but this file doesn't reference it directly.

## Notes
- The body-parser test deliberately uses a real parser rejection rather than a hand-built error. This verifies that the fields body-parser actually sets are the ones the handler reads.
- A client status is passed through only when the error is `expose`d and the status is 4xx. The `expose: false` and exposed-5xx tests cover each half of that rule.
- `multer` is imported dynamically inside the tests.
- Responses use an `errors` array of `{ code, message, details? }`.
