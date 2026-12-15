---
source: tests/unit/infrastructure/http/middlewares/idempotency.test.ts
source_sha256: 8d21aea1adbdfee7de13bb3ddae8465461ba4e5deec56f138ab295cf2c9c1de9
context_sha256: 4c4bea673146160622005f01ecd04e414c839a05d1ddc4fd2c5bb1e75d86f15b
generated_at: 2026-12-14T16:21:18.017714+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/idempotency.test.ts

## Purpose
Unit tests for the `idempotencyKey` middleware, focused mainly on its request fingerprint. Logically equal bodies must produce the same fingerprint and different ones must not. The tests assert this through the calls the middleware makes to the mocked `idempotency-model`, so no database is needed. The 409/422/replay outcomes against a real database are covered elsewhere, in `tests/contract/idempotency.test.ts`.

## Key elements
- **Mock of `idempotency-model`**: replaces `idempotencyRecordModel` with `create`, `updateOne` (resolves `undefined`) and `findOne` (resolves `null` via `lean().exec()`).
- **`create` / `updateOne` / `findOne`**: typed `jest.Mock` handles on the mocked model. `create.mock.calls` is where fingerprints and keys are read back.
- **`flush`**: awaits `setImmediate` so the mocked `create().then(...)` chain settles before assertions.
- **`makeRequest(key, body, path)`**: builds a stub `Request` with only the fields the middleware reads. These are the `idempotency-key` header, `POST`, route `/widgets/:id`, `params`, `caller` (tenant scope), `body` and `ip`.
- **`fingerprintOfFirstClaim`**: runs a claim for `key-1` with `{ a: 1 }` and returns the stored fingerprint.
- **`collideWithInFlight(fingerprint, ageMs)`**: makes `create` reject once with a duplicate-key error (`code: 11000`) and `findOne` return an `in_flight` record last updated `ageMs` ago.
- **`describe('idempotencyKey')`**: resets `create` before each test. The visible cases are:
  - Fingerprints are the same regardless of top-level or nested key order, and differ when a value changes.
  - Fingerprints are not a bare SHA-256 of the body (a 64-hex-character string that is not the unsalted hash), so a password in the body is not guessable from a dump.
  - Two resources behind one route template (`/widgets/a` vs `/widgets/b`) fingerprint differently.
  - With no key, the middleware calls `next()` and never touches the ledger.
  - Illegal keys and malformed quoted keys (`"abc`, `"a\"b"`, `""`, `"abc"x`) get a 422 `VALIDATION_ERROR` before any ledger access.
  - A quoted key `"abc"` claims the same record as the bare `abc`.
  - A body with an own `__proto__` key (top level, nested, or in an array) is refused with 422. Proto-like keys such as `protoype` or `__proto_` run normally.
  - A failing replay lookup after a collision is answered via `next(error)`.
  - If the colliding record has vanished (the lookup returns `null`), the create is retried once.
- **Imported but not used in the visible portion**: `registerOutcomeUnknownSink`, `requireIdempotencyKey`, `settleIdempotencyMarks`, `OutcomeUnknownSink`, `logger`, `rejectResponse`. They are presumably used by tests later in the file.

## Relationships
- **`src/infrastructure/http/middlewares/idempotency.ts`**: the system under test. It supplies `idempotencyKey`, `requireIdempotencyKey`, `settleIdempotencyMarks`, `registerOutcomeUnknownSink` and the `OutcomeUnknownSink` type.
- **`src/infrastructure/http/middlewares/idempotency-model.ts`**: mocked entirely. The tests assert on its `create`, `updateOne` and `findOne` calls.
- **`src/infrastructure/http/response.ts`**: provides `rejectResponse`, imported for use in the tests.
- **`src/infrastructure/adapters/logger.ts`**: provides `logger`, imported for use in the tests.
- **`tests/support/express.ts`**: `makeResponseStub` supplies the stub `Response` whose `status` and `json` are asserted.
- **`tests/support/stub.ts`**: `asStub` casts partial objects to `Request`.

## Notes
- `__proto__` bodies must come from `JSON.parse` of a string, as express's body parser does. An object literal with `__proto__: {...}` sets the prototype instead of creating an own key.
- The tests assert on fingerprint properties (equal, different, 64-hex, not bare hash), never on exact bytes.
- Mocked `create` is reset to resolve `undefined` before each test, and the `flush()` calls (sometimes two) are needed for the collision and retry paths.
