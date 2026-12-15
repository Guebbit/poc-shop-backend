---
source: tests/integration/trust-proxy-warning.test.ts
source_sha256: b52ad6a88f395d090b2e07889af374af5ad4d994d6249e01a7cbefa4a5d197bf
context_sha256: 9a4606855b45d465d946bcb234aeb1ea82e1a0b70bb5a19a61a32ccf98dc7ebf
generated_at: 2026-12-14T15:52:15.182901+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/trust-proxy-warning.test.ts

## Purpose
Integration test that verifies the one proxy misconfiguration the app warns about: an `X-Forwarded-For` header arriving while `NODE_TRUST_PROXY_HOPS` is `0`. In that state a proxy sits in front of the app but isn't counted, so all callers share a single rate-limit bucket. The warning comes from express-rate-limit itself and is expected to surface through the app logger.

## Key elements
- `describe('a forwarded address while trust proxy is off')` with a single test: *is reported through the app logger, once, naming the header*.
- `jest.spyOn(logger, 'error')` replaces the logger's `error` with a no-op to capture calls, then restores it with `mockRestore()`.
- Three requests via `api()`:
  1. `GET /livez` with `X-Forwarded-For: 203.0.113.5`
  2. `GET /` with `X-Forwarded-For: 203.0.113.5`
  3. `GET /` with `X-Forwarded-For: 198.51.100.9`
- Filters captured `error` calls to those whose first argument is a string starting with `rate-limit: express-rate-limit`.
- Asserts exactly one such report, and that its second argument (stringified) contains `X-Forwarded-For`.

## Relationships
- `src/infrastructure/adapters/logger.ts`: provides the `logger` singleton whose `error` method is spied on to observe the library's warning.
- `tests/support/api.ts`: provides `api()` (imported as `@tests/api`), used to send requests to the app.

## Notes
- express-rate-limit checks only once per limiter, on the first request that reaches it. The forged-header request therefore has to be the first one in the file, and the test relies on that ordering.
- The probes (`/livez`, `/readyz`) are skipped by the global budget before that check runs. This is why the `/livez` request is not what triggers the warning, and why a container healthcheck can't use up the one-time check.
- The test relies on `NODE_TRUST_PROXY_HOPS` being `0` in the test environment. The file doesn't set it.
- Background is documented in `docs/understand/security.md#trust-proxy-and-the-two-ways-to-get-it-wrong`.
