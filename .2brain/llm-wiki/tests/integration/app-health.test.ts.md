---
source: tests/integration/app-health.test.ts
source_sha256: 22012877441ca8f0c1f0f7d99fbdeded974c0b8137e398353a59532aaf8cf78c
context_sha256: 2ceafed824e6c0b67629366d8d3affcb44ee5df442027acd56abd00c8cc3e5ab
generated_at: 2026-12-19T12:34:28.145669+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/app-health.test.ts

## Purpose
Integration tests for the system routes `/`, `/livez` and `/readyz`, plus request-id handling. The tests drive the real application from `src/app.ts` through the shared supertest harness, not a privately built express app. This stops the tests from passing against a middleware stack the real app doesn't have. Redis isn't started. A database is, because `/observability/events` authenticates with an admin session cookie, and a session needs a user.

## Key elements
- **`describe('System routes')`**
  - `GET /` returns 200, an `x-request-id` header and `body.status === 'ok'`.
  - An unknown route returns 404.
  - A client-supplied `x-request-id` is not adopted. The service answers with its own id. The access log entry (found by spying on `logger.log` for a message starting with `GET /`) carries `requestId` and `clientRequestId`.
  - With `NODE_TRUSTED_INGRESS=true`, the client's request id is adopted and echoed back.
  - A malformed id (`not-a-uuid`) is replaced with a generated UUID-shaped id.
- **`describe('GET /livez and GET /readyz across the process lifecycle')`**: a single sequential test that walks the readiness phases.
  - `/readyz` returns 503 with an empty body while booting. `/livez` returns 200 with an empty body.
  - After `markServerListening()`, `/readyz` returns 200 with an empty body.
  - After `markServerDraining()`, `/readyz` returns 503. `/livez` stays 200.
- `setupTestDb()` is called at module level to provision the database.

## Relationships
- `tests/support/api.ts`: provides `api()`, the supertest client against the real app. Every request goes through it.
- `tests/support/setup-test-db.ts`: `setupTestDb()` sets up the test database.
- `tests/support/environment.ts`: `setEnvironment()` sets `NODE_TRUSTED_INGRESS` for the trusted-ingress case.
- `src/infrastructure/runtime/readiness.ts`: `markServerListening` and `markServerDraining` move the readiness phase that `/readyz` reports.
- `src/infrastructure/adapters/logger.ts`: exports the `logger` object that the request-id test spies on (and mocks) to inspect the access-log metadata.

## Notes
- The readiness phase only moves forward. `src/app.ts`'s auto-start is skipped under `NODE_ENV=test`, so the process starts in "booting". The whole lifecycle is one test on purpose. Separate tests would only pass in file order, and the suite also runs shuffled.
- The malformed-id test uses a non-UUID string, not CR/LF. Node's http client already refuses a literal CR/LF in a header value. The UUID shape check is what closes the log-injection gap for values a client can actually send.
- The file's header comment mentions `/observability/*`, but no test in this file exercises those routes.
- The request-id behaviour is implemented in `request-context.ts`, which the tests reference but do not import.
