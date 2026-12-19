---
source: tests/unit/infrastructure/adapters/antibot-providers/turnstile.test.ts
generated_at: 2026-12-19T12:42:57.822270+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/antibot-providers/turnstile.test.ts

## Purpose
Unit tests for `turnstileProvider.verify`. Whenever Cloudflare does not pass a token, the verdict is `refused`. The tests pin down what gets logged in each case. The log level indicates who is at fault: an error for the deployment's secret, a warning for Cloudflare or the network, and nothing for the visitor.

## Key elements
- `spies()`: helper that mocks `logger.warn` and `logger.error` (silenced, returning `logger`) and returns both spies for assertions.
- `beforeEach`: sets `NODE_ANTIBOT_PROVIDER=turnstile` and `NODE_ANTIBOT_TURNSTILE_SECRET=the-deployment-secret` through `setEnvironment`.
- Each test mocks `globalThis.fetch` with a JSON `Response` (built with the standard `Response.json` static method) or a rejection. No real network is used.
- Test cases:
  - **Success** (`success: true`): resolves `'ok'`, with no warn or error logs.
  - **Secret codes** (`missing-input-secret`, `invalid-input-secret`): resolves `'refused'` and logs one `error`, "Turnstile refused the deployment secret", with `{ provider, errorCodes }`. No warn is logged. The serialized error calls must not contain the visitor token or the secret.
  - **Visitor codes** (`missing-input-response`, `invalid-input-response`, `timeout-or-duplicate`): resolves `'refused'` and logs nothing.
  - **Cloudflare-side codes** (`bad-request`, `internal-error`): resolves `'refused'` and warns "Turnstile verification failed" with `{ provider, errorCodes }`. No error is logged.
  - **Malformed `error-codes`** (a string, not an array): treated as `[]`. Resolves `'refused'` and warns with `errorCodes: []`.
  - **Non-2xx response** (503): resolves `'refused'` and warns with `{ provider, status: 503 }`.
  - **Network failure** (`fetch` rejects): resolves `'refused'` and warns with `{ provider, error: cause }`.

## Relationships
- Exercises `turnstileProvider` from `src/infrastructure/adapters/antibot-providers/turnstile.ts`, which is the code under test.
- Spies on `logger` from `src/infrastructure/adapters/logger.ts`, using its `warn` and `error` methods to check the log level and payload.
- Imports `setEnvironment` from `@tests/environment` (`tests/support/environment.ts`) to configure the provider and secret env vars.

## Notes
- Log payloads use `provider: 'turnstile'` and either `errorCodes`, `status` or `error`, depending on the failure type.
- Because `fetch` is mocked with `jest.spyOn` in each test, the suite relies on mock restoration between tests (via jest config). The file does not do this itself.
