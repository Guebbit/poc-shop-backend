---
source: tests/unit/infrastructure/persistence/mongo-errors.test.ts
source_sha256: b9824b7b608c8724486ad49889d6cd19ae783d00f4ec5292d2171e68ac53a71d
context_sha256: a375e9894ab423c080e60002e653afa6ba5ee369f7b3406532c324e2af5aae8c
generated_at: 2026-12-14T16:28:51.424186+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/mongo-errors.test.ts

## Purpose
Unit tests for the driver-level Mongo error predicates in `src/infrastructure/persistence/mongo-errors.ts`. They pin down that errors are classified by stable discriminators (numeric `code`, error `name`) rather than by message text or `instanceof`, with one narrow message-based exception for Mongoose's buffering timeout.

## Key elements
- `makeDuplicateKeyError()` — local helper that builds an `Error` with an E11000-style message and `code: 11_000`.
- `describe('isDuplicateKey')` — true for code `11000`. False for an E11000 message with no code, for a near-miss code (`11001`), for an ordinary error, and for `undefined`.
- `describe('isQueryTimeout')` — true for code `50` (MaxTimeMSExpired). False for a time-limit message without the code, for a duplicate-key code, for an ordinary error, and for `undefined`.
- `describe('isConnectionError')`:
  - Parameterised over the names `MongoServerSelectionError`, `MongooseServerSelectionError`, `MongoNetworkError`, `MongoNotConnectedError` and `MongoNetworkTimeoutError`. Each is recognised by `name` alone.
  - Recognises a bare `mongoose.Error` whose message is the "buffering timed out after 10000ms" text.
  - Rejects a bare `mongoose.Error` with an unrelated message ("Aggregate has empty pipeline"), plus an ordinary error and `undefined`.

## Relationships
- Imports `isDuplicateKey`, `isConnectionError` and `isQueryTimeout` from `@infrastructure/persistence/mongo-errors`, which resolves to `src/infrastructure/persistence/mongo-errors.ts`. That module is the only code under test.

## Notes
- Message matching is deliberately avoided for duplicate keys and timeouts. The tests state that E11000 text names the index and value, so it would break when an index is renamed and could match a message that merely quotes it.
- `isConnectionError` is tested with plain `Error` objects given a `name`, so classification must not rely on `instanceof`.
- The bare `MongooseError` is the base class for other Mongoose throws, so its message is the only signal. The negative test guards against treating programmer errors as outages.
- The file imports `mongoose` only to construct real `mongoose.Error` instances for the buffering-timeout cases.
- The tests use the global `describe`/`it`/`expect` with no explicit import.
