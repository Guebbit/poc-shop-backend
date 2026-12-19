---
source: tests/contract/system.test.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:36:53.747155+00:00
=======
generated_at: 2026-12-19T06:28:32.211145+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/contract/system.test.ts

## Purpose
<<<<<<< HEAD
Contract tests for the system routes (`/`, `/livez`, `/readyz`, and the `/.well-known/security.txt` route) and the shared 404 error document. It checks the HTTP status, content type and body of each route through the API test client.

## Key elements
- **`GET /`**: expects 200 with `body.status === 'ok'`. The header comment says this is declared as `HealthPing`.
- **`GET /livez`**: expects 200. The case title says the body is empty.
- **`GET /readyz`**: a single test that expects 503 while booting. It then calls `markServerListening()` and expects 200. The case title says both bodies are empty.
- **`GET /.well-known/security.txt`**: three cases.
  - Configured: with `NODE_SECURITY_CONTACT` and `NODE_SECURITY_EXPIRES` set, expects 200, `text/plain` with `charset=utf-8`, a `Contact:` line, and an `Expires:` line normalized to `2099-01-01T00:00:00.000Z`.
  - Expired: a past `Expires` returns 404 even though a contact is set.
  - Unconfigured: returns 404.
  - An `afterEach` resets both env vars to `undefined`.
- **`error envelopes`**: an unmatched route returns 404 with `application/problem+json`. The body matches `{ type: 'about:blank', title: 'Not Found', status: 404 }` and has an `errors` array.

## Relationships
- `tests/support/contract.ts`: imported for its side effects (`import '@tests/contract'`). The page doesn't show what it sets up.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called once at module level.
- `tests/support/api.ts`: `api()` supplies the request client used in every test.
- `tests/support/environment.ts`: `setEnvironment()` sets and clears the security.txt env vars.
- `src/infrastructure/runtime/readiness.ts`: `markServerListening()` moves the readiness phase from booting to ready.

## Notes
- The readiness test is deliberately one case. `src/app.ts`'s auto-start never fires under `NODE_ENV=test`, so the process starts in `booting`, and the phase only moves forward. Splitting it into separate cases would pass only in file order.
- Since the phase never moves back, any test after `markServerListening()` in this file sees a ready server.
=======
Contract tests for the system routes (`/`, `/livez`, `/readyz`, and the well-known security contact route) and the shared 404 error document. Each test calls the app through the test API helper and asserts the status, content type and body shape.

## Key elements
- `setupTestDb()`: called once at module level to prepare the test database.
- `describe('GET /')`: expects 200 and `body.status === 'ok'`. The header comment calls this shape `HealthPing`.
- `describe('GET /livez')`: expects 200 with an empty body.
- `describe('GET /readyz')`: a single case that expects 503 while booting, calls `markServerListening()`, then expects 200.
- `describe('GET /.well-known/security.txt')` (an HTTP route, not a repository file):
  - When `NODE_SECURITY_CONTACT` and a future `NODE_SECURITY_EXPIRES` are set, it returns 200 with `text/plain; charset=utf-8`. The body contains the `Contact:` line and `Expires:` normalized to `2099-01-01T00:00:00.000Z`.
  - It returns 404 when `Expires` is in the past, even if a contact is set.
  - It returns 404 when nothing is configured.
  - An `afterEach` resets both env vars to `undefined`.
- `describe('error envelopes')`: an unmatched route returns 404 as `application/problem+json`. The body matches `{ type: 'about:blank', title: 'Not Found', status: 404 }` and has an `errors` array.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effects only. It presumably sets up contract validation, but this file doesn't show that.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/api.ts`: provides `api()`, which issues the requests.
- `tests/support/environment.ts`: provides `setEnvironment()`, used to set and clear the security contact env vars.
- `src/infrastructure/runtime/readiness.ts`: provides `markServerListening()`, which moves the readiness phase from booting to ready.

## Notes
- The `/readyz` booting and ready checks must stay in one test. `src/app.ts` doesn't auto-start under `NODE_ENV=test`, so the process starts in "booting". The phase only moves forward, so separate cases would pass only in file order.
- The security contact tests reset their env vars in `afterEach`, which keeps the "unconfigured" 404 case independent of the others.
>>>>>>> core
