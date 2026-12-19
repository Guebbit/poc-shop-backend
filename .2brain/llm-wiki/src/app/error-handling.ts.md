---
source: src/app/error-handling.ts
source_sha256: 304348f104e11d084dbeb66a8b3480fde500e5b313c54d99f015430b388c9060
<<<<<<< HEAD
context_sha256: c9910e0aab48f0a3ac916c0d5f3cbd62acec127e29cd9b7039acfc091f063276
generated_at: 2026-12-14T10:43:05.023418+00:00
=======
context_sha256: 916993f116e4b117e262aae96d93ddfdbdda2aaecb431e038d76b858b0f5d950
generated_at: 2026-12-19T06:11:29.569098+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/app/error-handling.ts

## Purpose
<<<<<<< HEAD
Defines what happens to a failure nobody else handled, at two levels: inside a request (the Express global error handler) and outside one (process-level `unhandledRejection` / `uncaughtException` handlers). `installErrorHandling` wires both up.
=======
Defines what happens to a failure nobody else handled, at two levels. Inside a request, it provides the global Express error handler. Outside a request, it provides the process-level `unhandledRejection` and `uncaughtException` handlers. `installErrorHandling` wires both up.
>>>>>>> core

## Key elements
- **`handleUncaughtError(thrown, request, response, next)`** (exported): the global Express error handler.
  - Wraps non-`Error` throws in an `Error`.
<<<<<<< HEAD
  - If `response.headersSent`, it calls `next(error)` so Express closes the connection.
  - Otherwise it resolves a status, logs once, and responds.
  - Logs at `error` for 5xx and `warn` for 4xx, with `requestId`, `statusCode` and the (possibly reduced) error.
  - Records the error on the active span only for 5xx.
  - Response by case:
    - `MulterError`: a single translated item (`generic.error-upload-refused`), keeping multer's `code`, and the field name via `fieldError` when one is known.
    - 503: increments `queryTimeoutsTotal` if `isQueryTimeout`, then calls `rejectServiceUnavailable`.
    - Other 5xx: `rejectResponse(response, 500)`.
    - Other 4xx: `rejectResponse(response, status)`.
- **`handleUnhandledRejection(reason)`** (exported): increments `processUnhandledRejectionsTotal`, audit-logs `process.unhandledRejection`, and lets the process keep running.
- **`installErrorHandling(app)`**: mounts `handleUncaughtError` with `app.use`. Outside the test environment it also registers the process handlers. The `uncaughtException` handler audit-logs, then calls `process.exit(1)`.
- **`clientErrorStatus`** (internal): trusts the `http-errors` contract. It returns the status only when `expose === true` and `status`/`statusCode` is a number in 400–499.
- **`resolveStatus`** (internal): picks the status once, so the log line and the response agree. Order of precedence:
  1. `MulterError`: 413 for `LIMIT_FILE_SIZE` / `LIMIT_FIELD_VALUE`, otherwise 400.
  2. A declared client error.
  3. The status from `databaseErrorInterpreter`.
- **`loggableError`** (internal): for a declared client error carrying a string `type` (body-parser), it logs `{ type }` only. Otherwise it passes the raw error through.

## Relationships
- `src/app.ts`: the app composition root; `installErrorHandling` must run after routes are installed, because the Express error handler only catches what was mounted before it.
- `src/infrastructure/http/response.ts`: `rejectResponse` and `fieldError` build the client responses.
- `src/infrastructure/http/errors.ts`: `databaseErrorInterpreter` (status fallback) and `rejectServiceUnavailable` (503 answer).
- `src/infrastructure/persistence/mongo-errors.ts`: `isQueryTimeout`.
- `src/infrastructure/adapters/logger.ts`: `logger` for request errors and `auditLogger` for process-level events. `redactFormat` there serializes `Error` into `{name, message, stack}`.
- `src/infrastructure/adapters/log-scrub.ts`: `scrubError` decides whether the headline may include the error's message.
- `src/infrastructure/observability/metrics-database.ts` (`queryTimeoutsTotal`), `src/infrastructure/observability/metrics-process.ts` (`processUnhandledRejectionsTotal`) and `src/infrastructure/observability/tracer.ts` (`recordErrorOnActiveSpan`).
- `src/infrastructure/i18n/index.ts`: `t` translates the multer refusal message.
- `src/infrastructure/runtime/config.ts`: `isTestEnvironment` skips the process handlers under a test runner.
- `docs/understand/defences/disclosure.md` and `docs/understand/defences/runtime.md`: the neighbouring defence docs in the graph.
- `package.json`: related via the graph. The file imports `multer` and `express` types.

## Notes
- The client never sees the error's message. 5xx and 4xx responses use constants derived from the status, to avoid leaking paths, hosts or keys. `expose: true` is not treated as permission to forward library text.
- Body-parser messages quote the request body, so only `type` is logged for them.
- `handleUncaughtError` is mounted last, after the 404 catch-all. A test can't reach it by adding a throwing route to `app`, which is why it is exported.
- No process handlers are registered under a test runner, so Jest can attribute rejections to the test that caused them.
- An unhandled rejection is counted and survives. An uncaught exception always exits with code 1, because process state is then unknown.
- The `databaseErrorInterpreter` branch is a safety net for controllers that forgot their own `.catch()`, not a substitute for one.
=======
  - If headers are already sent, it calls `next(error)` so Express closes the connection.
  - Otherwise it resolves a status, records the error on the active span if the status is 5xx, and logs once.
  - The log level is `error` for 5xx and `warn` for 4xx.
  - Responses by case:
    - `MulterError`: translated upload-refused message, keeping multer's `code`, with a field-level item when `field` is set.
    - 503: increments `queryTimeoutsTotal` if the error is a query timeout, then calls `rejectServiceUnavailable`.
    - Other 5xx: a constant 500 via `rejectResponse`.
    - Other 4xx: `rejectResponse(response, status)`.
- **`handleUnhandledRejection(reason)`** (exported): increments `processUnhandledRejectionsTotal` and writes an audit log entry. The process keeps running.
- **`installErrorHandling(app)`** (exported): mounts `handleUncaughtError` and registers the process handlers. The `uncaughtException` handler audit-logs the error and origin, then calls `process.exit(1)`.
- **`clientErrorStatus`** (internal): reads the `http-errors` contract. It returns a status only if `expose === true` and `status` or `statusCode` is a number in 400–499.
- **`resolveStatus`** (internal): decides the status once, so the log and the response agree. The order is:
  1. `MulterError`: 413 for `LIMIT_FILE_SIZE` or `LIMIT_FIELD_VALUE`, otherwise 400.
  2. A declared client error.
  3. `databaseErrorInterpreter`.
- **`loggableError`** (internal): for a declared client error with a string `type` (such as body-parser errors), it logs only `{ type }`. Anything else is logged unchanged.

## Relationships
- **`src/app.ts`**: the app setup that the handler is mounted on. `installErrorHandling` must run after `installRoutes`.
- **`src/infrastructure/http/response.ts`**: `rejectResponse` and `fieldError` build the client responses.
- **`src/infrastructure/http/errors.ts`**: `databaseErrorInterpreter` supplies the fallback status. `rejectServiceUnavailable` produces the 503 reply.
- **`src/infrastructure/persistence/mongo-errors.ts`**: `isQueryTimeout` identifies query timeouts.
- **`src/infrastructure/adapters/logger.ts`**: `logger` and `auditLogger`. Its `redactFormat` serializes `Error` objects, which is why raw errors are passed to it.
- **`src/infrastructure/adapters/log-scrub.ts`**: `scrubError` decides whether the error message may appear in the log headline.
- **`src/infrastructure/observability/*`**:
  - `tracer.ts`: `recordErrorOnActiveSpan`.
  - `metrics-database.ts`: `queryTimeoutsTotal`.
  - `metrics-process.ts`: `processUnhandledRejectionsTotal`.
- **`src/infrastructure/i18n/index.ts`**: `t` supplies the translated upload-refused message.
- **`src/infrastructure/runtime/config.ts`**: `isTestEnvironment()` skips the process handlers under a test runner.
- **Tests**: `tests/integration/auth-hardening.test.ts` and `tests/integration/kernel/session-failure-fails-closed.test.ts` are neighbors in the graph.

## Notes
- Clients never see `error.message`. 5xx and 4xx bodies use constant, status-derived copy, so `expose: true` is not treated as permission to forward library text.
- Body-parser messages quote the request body, so only their `type` is logged.
- Because the handler is mounted after the 404 catch-all, routes registered later cannot reach it. Tests therefore call `handleUncaughtError` directly.
- Under test environments, `installErrorHandling` still mounts the Express handler but skips both process-level handlers. This lets Jest attribute unhandled rejections to the test that caused them.
- An unhandled rejection is survivable. An uncaught exception always exits with code 1, in every environment.
- The `logger` call is wrapped in Stryker disable/restore comments (mutation testing).
>>>>>>> core
