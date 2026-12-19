---
source: src/infrastructure/http/errors.ts
source_sha256: 1fd69fb98a2d7b194d40166bb04b2c8706360e8db47bb3c7562dcfaaaf521bea
context_sha256: 5dcfeee933a4e9b0dee9fd062ea3693ec91bdcb299b4c991077611c93a48b3df
generated_at: 2026-12-19T11:00:07.007664+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/errors.ts

## Purpose
The single place where a database or driver failure (Mongo, Mongoose, or an unreachable Redis) is mapped to an HTTP status. Every model therefore answers a duplicate key, a bad ObjectId or an outage the same way. It deliberately has no "throw with a status from anywhere" facility. Middleware that already holds a `Response` calls `rejectResponse` directly. The file suggests `http-errors` if a general facility is ever needed.

## Key elements
- **`ConflictError`**: base class for domain errors that deserve 409. Each module throws its own subclass, and the interpreter recognises the family with `instanceof`. Subclasses must set their own `name`.
- **`isInfrastructureError(error)`**: true for a Mongo connection error, a Redis connection error, a query timeout, or a `ServiceBusyError`. These are server-side problems, so they map to 503.
- **`databaseErrorInterpreter(error)`**: returns a `[httpCode, message]` tuple. Branches are checked in this order:
  - an own `kind` property (CastError) → 422 "Invalid identifier"
  - duplicate key → 409 "Already exists"
  - `BSONError` by name → 422 "Invalid identifier"
  - `ValidationError` by name → 422 "Invalid request"
  - `ConflictError` → 409 with the error's message
  - `PreconditionFailedError` → 412 "Precondition failed"
  - query timeout → 503 "Query timed out"
  - other infrastructure errors → 503 "Service unavailable"
  - anything else → 500, using `.message` when it is a non-empty string, otherwise "Unknown error"
  - non-objects such as `null`, strings or numbers → 500 "Unknown error"
- **`rejectServiceUnavailable(response, error?)`**: sends a 503 through `rejectResponse`. The error code is `QUERY_TIMEOUT` for a killed query and `SERVICE_UNAVAILABLE` otherwise, with messages from `t('generic.…')`. `rejectResponse` adds `Retry-After`.
- **`rejectDatabaseError(response, context, error)`**: the entry point for controller `.catch` handlers. It interprets the error, logs it, then sends a 503 via `rejectServiceUnavailable` or any other status via `rejectResponse(response, status)`. The driver message is logged and never returned to the client.
- **`rejectDatabaseEnvelope(context, error)`**: the same as `rejectDatabaseError`, but for services with no `Response`. It returns the reject envelope instead of sending it. The visible part of the file does not show its body.
- Internal `logDatabaseFailure` and `serviceUnavailableError` (not exported).

## Relationships
- **`src/infrastructure/persistence/mongo-errors.ts`** supplies `isDuplicateKey`, `isConnectionError` and `isQueryTimeout`.
- **`src/infrastructure/persistence/versioning.ts`** supplies `PreconditionFailedError`, which maps to 412.
- **`src/infrastructure/adapters/redis.ts`** supplies `isRedisConnectionError`.
- **`src/infrastructure/runtime/busy.ts`** supplies `ServiceBusyError`, which maps to 503.
- **`src/infrastructure/http/response.ts`** supplies `rejectResponse` and `generateReject`, which build the actual HTTP and envelope responses.
- **`src/infrastructure/i18n/index.ts`** supplies `t()` for the 503 messages.
- **`src/infrastructure/adapters/logger.ts`** is used for logging. It uses `warn` for 4xx and `error` for 5xx, and its serializer attaches stacks and scrubs messages.
- **`src/infrastructure/observability/tracer.ts`**: `recordErrorOnActiveSpan` marks the trace as failed on 5xx.
- **`src/infrastructure/observability/metrics-database.ts`**: `queryTimeoutsTotal` is incremented on query timeouts.
- `@api/error-codes` is imported type-only, for `ErrorCode`.
- The file's header points to `src/app/error-handling.ts` (the global handler) and controllers such as `src/modules/account/controllers/get-refresh-token.ts` as the intended callers of the reject helpers. The visible content does not confirm which neighbours import it.

## Notes
- `BSONError` and `ValidationError` are matched by `name`, not `instanceof`. `bson` is a transitive dependency of two packages, so `instanceof` against the wrong copy would silently return false. `ConflictError` is defined only here, so `instanceof` is safe for it.
- The `kind` check uses `Object.prototype.hasOwnProperty.call`, so it works on null-prototype objects.
- The 500 log headline uses the error class name rather than its message, because the message can quote data.
- A 4xx is logged at `warn` and a 5xx at `error`, so routine 409 and 422 responses do not page like real outages.
- The `ErrorCode` import is type-only because this file sits on the `contracts:bundle` module-load path, which runs before `@api/error-codes` exists.
- New status mappings belong in `databaseErrorInterpreter`, not in controllers.
- `request-id` is read from the `x-request-id` response header, which the request-id middleware sets, and is included in the log line.
