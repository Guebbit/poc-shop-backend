---
source: tests/unit/infrastructure/adapters/antibot-providers/turnstile.test.ts
generated_at: 2026-12-14T16:12:02.114914+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/antibot-providers/turnstile.test.ts

## Purpose
Unit tests for `turnstileProvider.verify`. They pin down every way the Turnstile provider can refuse a token and what each refusal logs. The verdict is always `'refused'` when Cloudflare doesn't pass the token. The log level signals who is at fault: an `error` for the deployment (a bad secret), a `warn` for Cloudflare or the network, and nothing for the visitor.

## Key elements
- `spies()`: helper that stubs `logger.warn` and `logger.error` (silenced, returning `logger`) so each test can assert on them.
- `beforeEach`: sets `NODE_ANTIBOT_PROVIDER=turnstile` and `NODE_ANTIBOT_TURNSTILE_SECRET=the-deployment-secret` through `setEnvironment`.
- `fetch` is mocked with `jest.spyOn(globalThis, 'fetch')`, resolving to a JSON-bodied `Response` (built with the standard `Response.json` static method) or rejecting.
- Test cases, each with the expected verdict and logging:
  - **Success** (`success: true`): resolves `'ok'` and logs nothing.
  - **Secret codes** (`missing-input-secret`, `invalid-input-secret`): `'refused'`, one `error` call with `'Turnstile refused the deployment secret'` and `{ provider, errorCodes }`. No `warn`. The logged calls must not contain the visitor token or the secret.
  - **Visitor codes** (`missing-input-response`, `invalid-input-response`, `timeout-or-duplicate`): `'refused'`, no `warn` or `error`.
  - **Service codes** (`bad-request`, `internal-error`): `'refused'`, `warn` with `'Turnstile verification failed'` and `{ provider, errorCodes }`. No `error`.
  - **Malformed `error-codes`** (a string rather than an array of strings): treated as `[]`, `'refused'`, with a `warn` and no `error`.
  - **Non-2xx response** (503): `'refused'`, `warn` with `{ provider, status: 503 }`.
  - **Network failure** (`fetch` rejects): `'refused'`, `warn` with `{ provider, error: cause }`.

## Relationships
- Tests `turnstileProvider` from `src/infrastructure/adapters/antibot-providers/turnstile.ts` through its `verify(token)` method.
- Spies on `logger` from `src/infrastructure/adapters/logger.ts` and asserts on `warn` and `error`.
- Uses `setEnvironment` for the provider and secret configuration. It is imported from `@tests/environment`, which corresponds to `tests/support/environment.ts`.

## Notes
- The import alias `@tests/environment` is used here, not a path under `support/`.
- The secret-error test serialises `error.mock.calls` with `JSON.stringify` to check that neither secret nor token leaks into logs.
- Only the `fetch` mock and logger spies are set up in the file. Nothing in it restores mocks, so any cleanup would have to come from the Jest configuration, which isn't shown here.
