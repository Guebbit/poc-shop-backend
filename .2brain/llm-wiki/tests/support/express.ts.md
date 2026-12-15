---
source: tests/support/express.ts
source_sha256: 2b03456b4aa602eacaa829d65573de97673fd492e690d27326ef59f161e172b3
context_sha256: 99785e3b7d5fe8df09ca8d16ed2099246fe6424d80c5d29b99bf09bd679d10ce
generated_at: 2026-12-14T16:00:47.932389+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/express.ts

## Purpose
Provides a chainable Express `Response` stub for unit tests where the code under test *writes* a response (middlewares, error responders, a controller's rejection path) and the assertion is on what reached `status()`/`json()`. It is not for endpoint-level tests: it skips routing, the middleware chain, auth, serialization and the global error handler, which is the job of `tests/support/http.ts` (real app over supertest).

## Key elements
- `ResponseStub` (type): `Response` intersected with `jest.Mock` members: `status`, `json`, `end`, `setHeader`, `hasHeader`, `getHeader`, `removeHeader`, `vary`. Keeping `jest.Mock` on the type lets tests assert call order and count.
- `makeResponseStub()`: builds the stub via `asStub<ResponseStub>`.
  - `status`, `json` and `end` return the response itself, so `response.status(404).json(body)` works as in production code.
  - `setHeader`, `getHeader`, `hasHeader` and `removeHeader` are backed by an internal `Map` with lower-cased names, so they answer truthfully.
  - `vary` is a plain mock with no behavior.

## Relationships
- Imports `asStub` from `tests/support/stub.ts` to cast the partial object to `ResponseStub`.
- Used by the unit tests that exercise response-writing code, including:
  - HTTP infrastructure: `errors`, `response`, and the `human-challenge`, `idempotency` and `upload` middlewares.
  - App-level: `tests/unit/app/error-handling.test.ts`.
  - Surfaces: `create-update-controller.test.ts`.
  - Kernel: `authorizations` and `step-up`.
  - Module tests: account `get-refresh-token` and observability `metrics-scraper`.

## Notes
- A bare `jest.fn()` for `status` returns `undefined`, so `.json(...)` would throw before recording. The failure would then look like a bug in the code under test, which is why the methods are chained.
- The header methods are stateful because `rejectResponse` calls `hasHeader` before adding a default challenge and reads `x-request-id`.
- `headers` is created fresh on each call, so stubs don't share header state.
- The stub has no `send`, `redirect`, `type`, etc. Code that calls other `Response` methods will fail on the stub.
