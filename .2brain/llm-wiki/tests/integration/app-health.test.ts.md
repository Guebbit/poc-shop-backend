---
source: tests/integration/app-health.test.ts
source_sha256: 22012877441ca8f0c1f0f7d99fbdeded974c0b8137e398353a59532aaf8cf78c
context_sha256: 2ceafed824e6c0b67629366d8d3affcb44ee5df442027acd56abd00c8cc3e5ab
generated_at: 2026-12-14T15:33:31.398441+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/app-health.test.ts

## Purpose
Integration tests for the system routes: `/`, `/livez`, `/readyz` and request-ID handling (the page's `/observability/*` header mention is not directly exercised by any case here). The tests drive the real application from `src/app.ts` through the shared supertest harness, so they run against the actual middleware stack and not a privately built express app.

## Key elements
- `setupTestDb()` is called at module level. The file header says a database is needed because `/observability/events` authenticates with an admin session cookie. Redis is not started.
- `describe('System routes')` has these cases:
  - `GET /` returns 200, an `x-request-id` header and `body.status === 'ok'`.
  - An unknown route returns 404.
  - The service answers with its own request ID. A client-supplied `x-request-id` is not adopted. It is logged beside the service's ID as `clientRequestId`. The test spies on `logger.log` to check this.
  - With `NODE_TRUSTED_INGRESS=true` (set via `setEnvironment`), the client's request ID is adopted.
  - A malformed `x-request-id` (`not-a-uuid`) is replaced with a generated UUID-shaped value rather than reflected.
- `describe('GET /livez and GET /readyz across the process lifecycle')` has one sequential case:
  - `/readyz` returns 503 with an empty body while booting.
  - After `markServerListening()`, `/readyz` returns 200 with empty text.
  - After `markServerDraining()`, `/readyz` returns 503 again.
  - `/livez` returns 200 with empty text throughout, both while booting and while draining.

## Relationships
- `tests/support/api.ts`: provides `api()`, the supertest client used for every request.
- `tests/support/setup-test-db.ts`: provides `setupTestDb()`, which prepares the database for the suite.
- `tests/support/environment.ts`: provides `setEnvironment()`, used to set `NODE_TRUSTED_INGRESS`.
- `src/infrastructure/runtime/readiness.ts`: provides `markServerListening` and `markServerDraining`, which the test calls to move the readiness phase.
- `src/infrastructure/adapters/logger.ts`: the `logger` singleton. Its `log` method is spied on and mocked to capture the access-log entry.

## Notes
- Readiness only moves forward, and `src/app.ts` does not auto-start under `NODE_ENV=test`. The process therefore starts in "booting", and the whole lifecycle is walked in a single test. Separate cases would pass only in file order, and the suite also runs shuffled.
- The malformed-ID test uses an ordinary non-UUID string. Node's http client already refuses literal CR/LF in header values, so the shape check is what is being asserted.
- The logger spy is restored with `log.mockRestore()` right after the request.
- The trusted-ingress test calls `setEnvironment` without any reset visible in this file, so any restoration must happen in the helper or the harness.
