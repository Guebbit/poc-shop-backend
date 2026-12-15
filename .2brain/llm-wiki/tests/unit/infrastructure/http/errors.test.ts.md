---
source: tests/unit/infrastructure/http/errors.test.ts
source_sha256: 375ca02f3c174c9d8dd0160b1699bfe523724ebc208fa6f9c528d7c0e1f4a8d1
context_sha256: a2299944b918f01dba42d9b79a7f4a3e528035382f01875f010d742952f7f61f
generated_at: 2026-12-14T16:19:55.979894+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/errors.test.ts

## Purpose
Unit tests for the HTTP error helpers in `src/infrastructure/http/errors.ts`, mainly `databaseErrorInterpreter`. That function maps a driver or Mongoose error to an `[httpCode, message]` tuple, and `rejectDatabaseError` / `rejectDatabaseEnvelope` turn the tuple into a response. The tests pin which failures are reported as the client's fault (4xx) and which as the server's (500). Several branches exist because a real request once produced the wrong status or leaked driver text.

## Key elements
- **`mockedLogger`**: the `logger` from `@infrastructure/adapters/logger`, replaced via `jest.mock` with `log`/`info`/`warn`/`error` as `jest.fn()`, so tests can assert what was logged.
- **Fixture factories**:
  - `makeCastError`: an `Error` with an own `kind: 'ObjectId'`, plus `path` and `value`.
  - `makeDuplicateKeyError`: an `Error` with `code: 11000`.
  - `makeValidationError`: an `Error` with `name: 'ValidationError'`.
  - `makeBsonError`: an `Error` with `name: 'BSONError'`.
- **`describe('databaseErrorInterpreter')`**:
  - An ordinary `Error` gives `[500, message]`.
  - An empty message gives `'Unknown error'`.
  - `kind` is matched only as an own property, not an inherited one.
  - **CastError branch**:
    - Answers 422 with `'Invalid identifier'`.
    - Never yields `NaN`, because `res.status(NaN)` throws in Express.
    - Does not leak the `kind` type name.
    - Ignores any number that leads the message text.
- **Duplicate-key branch**: answers `[409, 'Already exists']` and does not echo the driver text (`E11000`, index name).
- **BSONError branch**: answers `[422, 'Invalid identifier']` and does not leak the id encoding. Matched by `name`, not `instanceof`.
- **ValidationError branch**: answers `[422, 'Invalid request']`, matched by `name`. It does not echo the failing paths or the schema message. An unrecognised error still falls through to 500.
- **ConflictError branch**:
  - A subclass answers 409 with its own message.
  - Matched by `instanceof`, so a same-named lookalike error gets 500.
  - An empty message becomes `'Unknown error'`.
- **PreconditionFailedError branch**: answers `[412, 'Precondition failed']`. `rejectDatabaseEnvelope('replaceProduct', …)` yields status 412 with an error code of `PRECONDITION_FAILED`.

## Relationships
- **`src/infrastructure/http/errors.ts`**: the module under test. The imports are `ConflictError`, `databaseErrorInterpreter`, `isInfrastructureError`, `rejectDatabaseEnvelope` and `rejectDatabaseError`.
- **`src/infrastructure/adapters/logger.ts`**: mocked wholesale, so logging assertions never touch the real logger.
- **`src/infrastructure/persistence/versioning.ts`**: supplies `PreconditionFailedError`, used to exercise the 412 branch.
- **`src/infrastructure/runtime/busy.ts`**: supplies `ServiceBusyError`. Only the import is visible in the shown part of the file.
- **`src/infrastructure/observability/metrics-database.ts`**: supplies `queryTimeoutsTotal`. Only the import is visible in the shown part, along with the OpenTelemetry imports (`SpanStatusCode`, `trace`, `Span`) and `ClientClosedError` from `redis`.
- **`tests/support/stub.ts`**: provides `asStub`, used to cast fixtures to `CastError`.
- **`tests/support/express.ts`**: provides `makeResponseStub`, a response stub for the `rejectDatabaseError` tests.

## Notes
- The `BSONError` and `ValidationError` branches match on `name`, not `instanceof`. `bson` comes in as a transitive dependency of two packages, so an identity check against the wrong copy would silently kill the branch.
- `ConflictError` deliberately uses the opposite contract. It has a single definition in infrastructure, so `instanceof` is safe, and a same-shaped error that doesn't extend it must not match.
- The empty-message fallback relies on `||` rather than `??`, so `''` falls through to `'Unknown error'`.
- The `POST /products/search` public endpoint with `{"id": ""}` was the real-world case behind the BSONError branch.
- Duplicate-key and validation errors are not echoed because they can contain user data such as email addresses.
