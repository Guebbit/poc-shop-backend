---
source: tests/unit/infrastructure/http/middlewares/request-logger.test.ts
source_sha256: 2f97d79718aadebe7305edf14cd71b3f5aa3287b50583bfce9c01272f549296f
context_sha256: adcf199843194f372efdb2ac1afaa282d2dcd28616ec65404e79ade65639f9dd
generated_at: 2026-12-14T16:23:43.272271+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/request-logger.test.ts

## Purpose
Unit tests for the `requestLogger` Express middleware. They check that the middleware passes control on immediately, writes one access-log line when the response finishes, picks the log level from the status code, and logs only a small set of metadata fields.

## Key elements
- **Module mocks**: `@infrastructure/adapters/logger` is replaced with a `logger` whose `log`, `info`, `warn` and `error` are `jest.fn()`. `@infrastructure/observability/metrics-http` is replaced so `getRouteLabel` always returns `'/products'`.
- **`mockLog`**: the mocked `logger.log`, used to assert on the access line.
- **`buildRequest(overrides)`**: builds a stub `Request` with `method: 'GET'`, `path` and `originalUrl` set to `/products`, and `requestId: 'req-1'`. Individual fields can be overridden.
- **`buildResponse(statusCode = 200)`**: builds a stub `Response` with a `statusCode` and a minimal event emitter. `once` registers handlers and `emit` runs them, then clears that event's listeners. This lets tests trigger `'finish'` by hand.
- **Test cases** (`describe('requestLogger')`, with `jest.clearAllMocks()` before each):
  - `next()` is called exactly once, right away.
  - Nothing is logged before `finish`.
  - A parameterized case checks the first argument to `logger.log` by status: 200 → `info`, 404 → `warn`, 500 → `error`.
  - The metadata (third argument to `log`) equals `{ requestId, method, route, statusCode, durationMs }`, where `durationMs` is any number. `headers`, `user_id`, `ip` and `userAgent` are all undefined.
  - Emitting `finish` twice produces only one log call.

## Relationships
- Tests `requestLogger` from `src/infrastructure/http/middlewares/request-logger.ts`.
- Mocks `src/infrastructure/adapters/logger.ts`, so no real logging happens and the calls can be inspected.
- Imports `asStub` from `tests/support/stub.ts` (via the `@tests/stub` alias) to build partial `Request` and `Response` objects.

## Notes
- The tests read the log call as `(level, <second argument>, meta)`. They only assert on the level (argument 0) and the metadata (argument 2). The second argument is never checked.
- `buildResponse` emits events by calling `emit` on the stub, so it only works for the `once`/`emit` pair defined there. Other `Response` methods are not implemented.
- `emit` clears its listeners after running them. The "does not log twice" test therefore passes if the middleware registers its handler with `once` or removes it itself. It would also pass if the middleware had its own guard against double logging.
- The route label comes from the mocked `getRouteLabel`, not from the request, so `route: '/products'` in the metadata does not show how the real route is resolved.
