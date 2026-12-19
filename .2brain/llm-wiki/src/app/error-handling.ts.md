---
source: src/app/error-handling.ts
source_sha256: 304348f104e11d084dbeb66a8b3480fde500e5b313c54d99f015430b388c9060
context_sha256: b63d7c49d11bf7ce59d6f79bdf010b40d5839cb3dc34579390a59529fa009c2c
generated_at: 2026-12-19T10:52:37.648857+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/error-handling.ts

## Purpose
Decides what happens to a failure nobody else handled, at two levels: inside a request (the global Express error handler) and outside one (process-level `unhandledRejection` and `uncaughtException` handlers). It logs each failure once, and it never sends internal error text to the client.

## Key elements
- **`handleUncaughtError(thrown, request, response, next)`** (exported): the global Express error handler.
  - It wraps non-`Error` throws in an `Error`.
  - If headers are already sent, it calls `next(error)` so Express closes the connection.
  - It resolves one status and uses it for both the log line and the response.
  - It records the error on the active span only for 5xx.
  - It logs at `error` for 5xx and `warn` for 4xx.
  - Responses:
    - `MulterError`: translated text `generic.error-upload-refused`, with the multer `code` kept. A `field` name is added when multer supplies one.
    - 503: `rejectServiceUnavailable`, and `queryTimeoutsTotal` is incremented first if `isQueryTimeout(error)`.
    - Other 5xx: a bare `rejectResponse(response, 500)`.
    - Other 4xx: `rejectResponse(response, status)`.
- **`handleUnhandledRejection(reason)`** (exported): increments `processUnhandledRejectionsTotal` and audit-logs `process.unhandledRejection`. The process keeps running.
- **`installErrorHandling(app)`** (exported): mounts `handleUncaughtError` and registers the process-level handlers. The `uncaughtException` handler audit-logs, then calls `process.exit(1)`.
- **`resolveStatus`** (internal): picks the status in this order:
  1. `MulterError`: 413 for `LIMIT_FILE_SIZE` or `LIMIT_FIELD_VALUE`, otherwise 400.
  2. A declared client error.
  3. The status from `databaseErrorInterpreter`.
- **`clientErrorStatus`** (internal): follows the `http-errors` contract. It requires `expose === true` and a numeric `status` or `statusCode` in 400–499. It does not branch on `.type` strings.
- **`loggableError`** (internal): for declared client errors with a string `type`, it logs only `{ type }`, because body-parser messages quote the client-controlled body. Any other error is logged unchanged.

## Relationships
- **`src/app.ts`**: the app wiring. `installErrorHandling` must run after routes are installed (`installRoutes`) and after the 404 catch-all.
- **`src/infrastructure/http/response.ts`**: `rejectResponse` builds the client response, and `fieldError` builds the per-field item for multer errors.
- **`src/infrastructure/http/errors.ts`**: `databaseErrorInterpreter` supplies the fallback status, and `rejectServiceUnavailable` sends the 503 answer.
- **`src/infrastructure/persistence/mongo-errors.ts`**: `isQueryTimeout` detects query timeouts.
- **`src/infrastructure/observability/*`**: `metrics-database.ts` provides `queryTimeoutsTotal`, `metrics-process.ts` provides `processUnhandledRejectionsTotal`, and `tracer.ts` provides `recordErrorOnActiveSpan`.
- **`src/infrastructure/adapters/logger.ts`**: provides `logger` and `auditLogger`. Its `redactFormat` serializes `Error` objects into `{name, message, stack}`, which is why raw errors are passed to it.
- **`src/infrastructure/adapters/log-scrub.ts`**: `scrubError` decides whether the logger will strip the message, which determines the log headline.
- **`src/infrastructure/i18n/index.ts`**: `t()` translates the upload-refused message.
- **`src/infrastructure/runtime/config.ts`**: `isTestEnvironment()` gates the process-level handlers.
- **Tests** (`src/modules/delivery/tests/unit/lost.test.ts`, `tests/integration/auth-hardening.test.ts`): they sit in the dependency graph. The file content doesn't show how they use it.

## Notes
- The handler is mounted last, so a test cannot reach it by adding a throwing route to `app`. It is exported so tests can call it directly.
- Clients only ever get constant, status-derived responses. `error.message` is never forwarded, even when `expose: true`.
- Under a test runner, `installErrorHandling` mounts the Express handler but skips the process-level handlers, so Jest's own handling attributes rejections to the test that caused them.
- `process.exit(1)` runs in every non-test environment after the uncaught exception is logged. Throwing instead would re-enter the handler.
- The `logger[...]` call is wrapped in Stryker disable/restore comments, so mutation testing skips it.
