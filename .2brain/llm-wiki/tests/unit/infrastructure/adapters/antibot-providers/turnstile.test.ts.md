---
source: tests/unit/infrastructure/adapters/antibot-providers/turnstile.test.ts
generated_at: 2026-12-15T06:42:42.209859+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/antibot-providers/turnstile.test.ts

## Purpose
Unit tests for `turnstileProvider.verify`, covering every way a Turnstile check can be refused and what the provider logs for each. The verdict is always `'refused'` when Cloudflare does not pass the token. The log level shows who is at fault: an error for the deployment's secret, a warning for Cloudflare or the network, and nothing for the visitor.

## Key elements
- `spies()` — helper that mocks `logger.warn` and `logger.error` (silenced, returning `logger`) and returns both spies for assertions.
- `beforeEach` — uses `setEnvironment` to set `NODE_ANTIBOT_PROVIDER=turnstile` and `NODE_ANTIBOT_TURNSTILE_SECRET=the-deployment-secret`.
- Success case — `{ success: true }` resolves to `'ok'` and nothing is logged.
- Secret errors (`missing-input-secret`, `invalid-input-secret`):
  - Resolves `'refused'`.
  - Logs one `error` with the message "Turnstile refused the deployment secret" and `{ provider, errorCodes }`.
  - No warning is logged.
  - The logged output contains neither the visitor token nor the secret.
- Visitor errors (`missing-input-response`, `invalid-input-response`, `timeout-or-duplicate`) — refused, with no warn and no error.
- Cloudflare-side errors (`bad-request`, `internal-error`) — refused, with a `warn` "Turnstile verification failed" and `{ provider, errorCodes }`. No error is logged.
- Malformed `error-codes` (a string, not an array) — treated as `[]`, with a warning.
- Non-2xx response (503) — refused, with a warning carrying `{ provider, status: 503 }`.
- Network failure (`fetch` rejects) — refused, with a warning carrying `{ provider, error: cause }`.

## Relationships
- Tests `turnstileProvider` from `src/infrastructure/adapters/antibot-providers/turnstile.ts`, calling its `verify` method with each scenario.
- Spies on `logger` from `src/infrastructure/adapters/logger.ts`. The log level and payload are the behavior under test.
- Imports `setEnvironment` from `@tests/environment` (`tests/support/environment.ts`) to configure the provider's env vars.

## Notes
- Each test stubs the global `fetch` with `jest.spyOn`, returning `Response.json(...)` bodies to simulate Cloudflare's answers. No restore appears in this file, so cleanup depends on the Jest config (for example `restoreMocks`).
- The secret-error test checks the serialized `error` mock calls for leaked secrets. This is a deliberate guard against logging credentials.
