---
source: tests/contract/system.test.ts
generated_at: 2026-12-19T12:31:51.799815+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/system.test.ts

## Purpose
Contract tests for the system routes (`/`, `/livez`, `/readyz`, and the well-known security contact route) and the shared 404 error document. Each test calls the app through the test API helper and checks status codes, content types, and body shape.

## Key elements
- `setupTestDb()`: called once at file level to prepare the test database.
- `GET /`: expects 200 and `body.status === 'ok'` (the `HealthPing` shape).
- `GET /livez`: expects 200 with an empty body.
- `GET /readyz`: a single test walks the whole lifecycle. It expects 503 while booting, calls `markServerListening()`, then expects 200.
- `GET /.well-known/security.txt`: a route under test, not a file in the repo. Three cases:
  - Configured with a contact and a future expiry: 200, `text/plain` with `charset=utf-8`, and the body contains `Contact: ...` and `Expires: ...` (normalized to `2099-01-01T00:00:00.000Z`).
  - Contact set but `Expires` in the past (2020): 404.
  - Unconfigured: 404.
  - An `afterEach` resets `NODE_SECURITY_CONTACT` and `NODE_SECURITY_EXPIRES` to `undefined`.
- `error envelopes`: an unmatched route returns 404 as `application/problem+json`. The body matches `{ type: 'about:blank', title: 'Not Found', status: 404 }` and has an `errors` array.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effects to set up contract checking.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/api.ts`: provides `api()`, used to make requests.
- `tests/support/environment.ts`: provides `setEnvironment`, used to set and clear the `NODE_SECURITY_CONTACT` and `NODE_SECURITY_EXPIRES` env vars.
- `src/infrastructure/runtime/readiness.ts`: provides `markServerListening()`, which moves the readiness phase from booting to ready.

## Notes
- The readiness phase only moves forward. `src/app.ts`'s auto-start does not fire under `NODE_ENV=test`, so the process begins in "booting". This is why the booting and ready checks share one test: splitting them would pass only in file order.
- The security contact route tests depend on the env vars being reset in `afterEach`. The "unconfigured" case relies on that reset.
