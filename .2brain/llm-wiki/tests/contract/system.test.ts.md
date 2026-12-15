---
source: tests/contract/system.test.ts
generated_at: 2026-12-14T15:20:23.391554+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/system.test.ts

## Purpose
Contract tests for the system HTTP routes (`/`, `/livez`, `/readyz`, and the well-known security-disclosure route) and the shared 404 error document. Each test calls the HTTP API and asserts the documented status, headers and body shape.

## Key elements
- `setupTestDb()` is called at module level to prepare the test database.
- `describe('GET /')` expects 200 with `body.status === 'ok'` (the `HealthPing` contract).
- `describe('GET /livez')` expects 200 (empty body per the test name).
- `describe('GET /readyz')` is a single test that checks 503 while booting, calls `markServerListening()`, then checks 200.
- `describe('GET /.well-known/…')` covers the security-disclosure route with three cases:
  - Configured: 200, `text/plain` with `charset=utf-8`, and a body containing `Contact:` and a normalized `Expires: 2099-01-01T00:00:00.000Z`.
  - Expired `NODE_SECURITY_EXPIRES` (2020) with a contact set: 404.
  - Unconfigured: 404.
  - An `afterEach` resets `NODE_SECURITY_CONTACT` and `NODE_SECURITY_EXPIRES` to `undefined`.
- `describe('error envelopes')` requests an unmatched route and expects 404 with `application/problem+json`. The body must match `{ type: 'about:blank', title: 'Not Found', status: 404 }` and include an `errors` array.

## Relationships
- `tests/support/contract.ts` is imported for its side effects (`@tests/contract`), which presumably set up the contract checks.
- `tests/support/setup-test-db.ts` provides `setupTestDb`.
- `tests/support/api.ts` provides `api()`, the HTTP client used for every request.
- `tests/support/environment.ts` provides `setEnvironment`, used to set and clear the security-contact env vars.
- `src/infrastructure/runtime/readiness.ts` provides `markServerListening`, which moves the readiness phase from booting to ready.

## Notes
- The readiness phase only moves forward, and `src/app.ts` auto-start never fires under `NODE_ENV=test`, so the process starts in "booting". The booting and ready checks therefore live in one test. Splitting them would pass only in file order.
- The security-disclosure route tests rely on the `afterEach` cleanup to keep env state from leaking between cases. The unconfigured case depends on it.
