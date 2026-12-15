---
source: src/infrastructure/http/errors.ts
source_sha256: 1fd69fb98a2d7b194d40166bb04b2c8706360e8db47bb3c7562dcfaaaf521bea
context_sha256: 8b8d262d4b67236b996085215c7794cffedf37a62d705b806a950064ae933925
generated_at: 2026-12-14T10:57:00.418415+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/errors.ts

## Purpose
The single place where a database or dependency failure (Mongo, Mongoose, or an unreachable Redis) is mapped to an HTTP status, so every model answers a duplicate key, a bad ObjectId, or an outage the same way. It deliberately has no "throw with a status from anywhere" facility. A middleware that already holds the `Response` calls `rejectResponse` directly instead.

## Key elements
- **`ConflictError`**: base class for domain errors that deserve 409. Modules subclass it, and the interpreter recognises the whole family via `instanceof`. Infrastructure names no module.
- **`isInfrastructureError(error)`**: true for a Mongo connection error, a Redis connection error, a query timeout, or a `ServiceBusyError`. These mean the server is at fault and map to 503.
- **`databaseErrorInterpreter(error)`**: returns a `[httpCode, message]` tuple. Branches, in order:
  - an own `kind` property (CastError): 422 "Invalid identifier"
  - a duplicate key: 409 "Already exists"
  - `name === 'BSONError'`: 422 "Invalid identifier"
  - `name === 'ValidationError'`: 422 "Invalid request"
  - `ConflictError`: 409
  - `PreconditionFailedError`: 412
  - a query timeout: 503 "Query timed out"
  - any other infrastructure error: 503 "Service unavailable"
  - otherwise 500, using the error's string `.message` or "Unknown error"
  - a non-object rejection: 500 "Unknown error"
- **`rejectServiceUnavailable(response, error?)`**: sends a 503 with code `QUERY_TIMEOUT` for a killed query, or `SERVICE_UNAVAILABLE` otherwise. Messages come from i18n `t(...)`. `rejectResponse` adds `Retry-After`.
- **`rejectDatabaseError(response, context, error)`**: the entry point for controller `.catch` handlers. It derives the status, logs the failure, and sends the response. For 503 it uses `rejectServiceUnavailable`, and for other statuses `rejectResponse(response, status)`. The driver's message is logged but never returned to the client.
- **`rejectDatabaseEnvelope(context, error)`**: the same logic for services that have no `Response` and return an envelope instead. Its body is cut off in the source I was given, so I can't describe its internals.
- **`logDatabaseFailure`** (internal): logs at `warn` for 4xx and `error` for 5xx. For 5xx it also calls `recordErrorOnActiveSpan`. A query timeout increments `queryTimeoutsTotal`. A 500 headline uses the error's class name rather than its message, since the message can quote data.

## Relationships
- **`src/infrastructure/http/response.ts`**: provides `rejectResponse` and `generateReject`, which build the actual reject responses.
- **`src/infrastructure/persistence/mongo-errors.ts`**: supplies `isDuplicateKey`, `isConnectionError`, and `isQueryTimeout`.
- **`src/infrastructure/persistence/versioning.ts`**: supplies `PreconditionFailedError`, mapped to 412.
- **`src/infrastructure/adapters/redis.ts`**: supplies `isRedisConnectionError`.
- **`src/infrastructure/runtime/busy.ts`**: supplies `ServiceBusyError`, mapped to 503.
- **`src/infrastructure/adapters/logger.ts`**: the log sink. Its `serializeError` attaches stack traces and scrubs messages, and the logger stamps `trace_id`.
- **`src/infrastructure/observability/tracer.ts`**: `recordErrorOnActiveSpan` marks the trace on 5xx.
- **`src/infrastructure/observability/metrics-database.ts`**: `queryTimeoutsTotal` counter.
- **`src/infrastructure/i18n/index.ts`**: `t()` supplies the 503 messages.
- **`@api/error-codes`**: type-only `ErrorCode` import.
- **Consumers**: controllers call `rejectDatabaseError` (for example `src/infrastructure/http/controller.ts`). `src/app/error-handling.ts` is described by the file's comments as sharing the 503 answer through `rejectServiceUnavailable`. Modules such as `src/modules/access/services/grants.ts` are the kind of caller that would subclass `ConflictError`.

## Notes
- `ErrorCode` is imported type-only. This file sits on the `contracts:bundle` module-load path, which runs before `@api/error-codes` exists.
- `BSONError` and `ValidationError` are matched by `name`, not `instanceof`, because `bson` is a transitive dependency of two packages and `instanceof` against the wrong copy silently returns false. `ConflictError` uses `instanceof` because the class is defined only here.
- The `kind` check uses `Object.prototype.hasOwnProperty.call` so it works on null-prototype objects.
- The branch order matters. The infrastructure check comes before the generic 500 fallback, which would otherwise treat an outage as a bug.
- The interpreter's 500 branch reads `.message` without requiring an `Error` instance.
- A new status mapping belongs in the interpreter, not in a controller.
- The doc comments point to `docs/understand/defences/disclosure.md`'s sibling docs on request flow and layering only indirectly; the rule that infrastructure names no module comes from the layering docs referenced in the source.
