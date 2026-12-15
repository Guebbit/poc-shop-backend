---
source: tests/unit/app/error-handling.test.ts
source_sha256: e9906a6d642d0174ad837f5285132fb29729035a6f1522d58f7c21a9be204496
context_sha256: c2237035b565b40248700cf651faf55edb68578bbf172bd18ef16a8fb28f59e8
generated_at: 2026-12-14T16:08:51.015491+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/error-handling.test.ts

## Purpose
Unit tests for `handleUncaughtError` and `handleUnhandledRejection` from `@app/error-handling`. The handler is driven directly, with no HTTP layer, to test the status-resolution branching (`resolveStatus` / `clientErrorStatus`), response codes, log content and level, span status, and the rejection counter. The express-level behaviour (a synchronous throw reaching the handler, real body-parser errors) is covered separately in `tests/integration/auth-hardening.test.ts`.

## Key elements
- **`requestStub()`**: a stub `Request` with `requestId`, `path` and `method`. The handler reads `requestId` for the log line.
- **`NEXT`**: a shared `jest.fn()` `NextFunction`. Cases assert it is not called, except the mid-stream case, which uses its own `next`.
- **`describe('handleUncaughtError')`**: covers status and body behaviour:
  - `statusCode` is used as a fallback when `status` is absent.
  - `status` wins when both fields are present.
  - A `statusCode` outside the accepted 4xx range falls through to 500.
  - A declared client status yields that status's catalogue code, e.g. `CONTENT_TOO_LARGE` for 413. Uncatalogued statuses such as 416 yield `CLIENT_ERROR`.
  - A `CastError` gets the same `UNPROCESSABLE_CONTENT` code whether `rejectDatabaseError` handled it or it escaped to the handler.
  - A thrown non-Error gets a generic 500 that does not echo the thrown value.
  - If `headersSent` is true, the error is passed to `next` and no status is set.
  - A nested block for a Mongo/Redis outage (`MongoServerSelectionError`) checks for 503, a `Retry-After` header, and no driver message in the body.
- **`loggedCall(error)`**: a helper that spies on `logger.warn` and `logger.error` and returns the first call's `[headline, meta]`.
- **`describe('… log content')`**: covers what gets logged:
  - A body-parser error logs only its `type`, never the quoted body.
  - A Mongo error is named by class in the headline, and the logger's `serializeError` scrubs the details.
  - Any other error is logged whole, with the headline `Error: boom`.
- **`describe('… log level')`**: a client error logs at `warn`, and a server error logs at `error`.
- **`spanAfter(error)`**: stubs the active OpenTelemetry span with a fake span and runs the handler.
- **`describe('… span status')`**: a 4xx leaves the span status unset, and a 5xx calls `setStatus` with `code: 2`.
- **`rejectionsCounted()`**: reads the current value of `processUnhandledRejectionsTotal` from the registry.
- **`describe('handleUnhandledRejection')`**: checks that every rejection is counted (including a non-Error) and that the handler does not throw.

## Relationships
- **`src/app/error-handling.ts`**: the module under test.
- **`src/infrastructure/http/errors.ts`**: `rejectDatabaseError` is used as the "controller caught it" path, to compare codes with the escaped path.
- **`src/infrastructure/adapters/logger.ts`**: `logger` is spied on, and `serializeError` is used to assert scrubbing.
- **`src/infrastructure/observability/metrics-process.ts`**: `processUnhandledRejectionsTotal` is read to verify counting.
- **`tests/support/express.ts`**: provides `makeResponseStub`.
- **`tests/support/stub.ts`**: provides `asStub`, which builds the typed `Request` and `Span` stubs.

## Notes
- Only the log-content, log-level and span-status suites call `jest.restoreAllMocks()` in `afterEach`. The `handleUncaughtError` suite does not spy on anything and has no cleanup.
- `loggedCall` and `spanAfter` mock the logger's `warn` and `error` methods, so no real log output occurs.
- The counter test compares against a "before" value rather than assuming zero, because the metric registry is shared across tests.
