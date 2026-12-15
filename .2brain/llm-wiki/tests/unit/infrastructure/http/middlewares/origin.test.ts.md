---
source: tests/unit/infrastructure/http/middlewares/origin.test.ts
source_sha256: 289635882bdabee0e07844159737ef2196218f7fdf945e2f4178bd62d801db36
context_sha256: 12bbcc7ff20f0813a4c645d969d679cf8dd06b8c4668a358a9e9f3d8f00083c9
generated_at: 2026-12-14T16:21:54.800229+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/origin.test.ts

## Purpose
Unit tests for the `requireAllowedOrigin` Express middleware. They pin the guard's contract: a request naming a foreign `Origin` is refused with 403 before anything else runs, while a request naming an allowed origin, or no `Origin` at all (curl, health checks, same-origin navigations), passes through to `next`.

## Key elements
- **`run(origin)`**: helper that builds a stub `Request` (`get('Origin')` returns the given value, path `/account/refresh`, method `POST`) and a stub `Response` (chainable `status`/`json`, plus header methods), invokes the middleware, and returns `{ next, response }`.
- **`jest.mock` of the audit module**: keeps the real exports but replaces `recordAudit` with a `jest.fn()`, so the suite can assert on what a refusal records.
- **`jest.mock` of `@infrastructure/http/request`**: `callerContextOf` always returns `{ requestId: 'request-1' }`.
- **`beforeEach`**: clears `recordAudit` calls and sets `NODE_CORS_ORIGIN` to `https://app.example,https://admin.example`.
- **Test cases**:
  - Both listed origins call `next` once.
  - A missing `Origin` calls `next` once.
  - `https://evil.example`, `https://app.example.evil.example`, `http://app.example` and `'null'` each get 403 and never call `next`. The suffix, scheme-mismatch and literal `'null'` cases are covered.
  - A refusal calls `recordAudit` with `coreAuditActions.SECURITY_FORBIDDEN`, outcome `failure`, and metadata `{ reason: 'foreign_origin', origin, route, method }`. A passing request records nothing.
  - An attacker-supplied origin is truncated to 200 characters in the audit metadata (a 500-character host is the input).
  - With `NODE_CORS_ORIGIN` unset, `http://localhost:8080` passes and `http://localhost:9999` is refused. This is the "developer default".

## Relationships
- **`src/infrastructure/http/middlewares/origin.ts`**: the unit under test (`requireAllowedOrigin`).
- **`src/infrastructure/observability/audit.ts`**: supplies `recordAudit` (mocked) and `coreAuditActions` (real, via `requireActual`).
- **`tests/support/environment.ts`**: `setEnvironment` sets or unsets `NODE_CORS_ORIGIN` per test.
- **`tests/support/stub.ts`**: `asStub` casts the partial request, response and `next` objects to their Express types.

## Notes
- Only the audit sink is mocked, so the suite owns the assertion on what a refusal leaves behind.
- The tests read the allowed-origin list from the environment on each call to `setEnvironment`. The default-list test changes the variable mid-test and runs the middleware again.
- The audit assertion's `expect.anything()` first argument is the caller context (from the mocked `callerContextOf`), though the test does not check its value.
