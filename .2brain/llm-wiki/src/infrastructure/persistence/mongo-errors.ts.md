---
source: src/infrastructure/persistence/mongo-errors.ts
generated_at: 2026-12-14T11:12:26.767169+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/mongo-errors.ts

## Purpose
Centralizes driver-level predicates for classifying Mongo/Mongoose write and connection failures. It keeps these "driver facts" out of the HTTP layer, so repositories and the HTTP error interpreter can share one definition of each check.

## Key elements
- `isDuplicateKey(error)`: true when the error has `code === 11000` (E11000, a unique index refused the write). It checks the code rather than the message, because the message names the index and would break if the index were renamed.
- `isQueryTimeout(error)`: true when the error has `code === 50` (`MaxTimeMSExpired`, a query killed at its `maxTimeMS`). It checks the code rather than using `instanceof`.
- `isConnectionError(error)`: true when the database was unreachable rather than a request being refused.
  - It matches by `.name` against `MongoServerSelectionError`, `MongooseServerSelectionError`, `MongoNetworkError`, `MongoNotConnectedError` and `MongoNetworkTimeoutError`.
  - It also matches a bare `MongooseError` whose message includes `"buffering timed out"`.
- `MAX_TIME_MS_EXPIRED`, `CONNECTION_ERROR_NAMES` and `BUFFERING_TIMEOUT_MESSAGE`: module-private constants backing the predicates above.

## Relationships
- `src/infrastructure/http/errors.ts`: its interpreters are the documented consumer. `isDuplicateKey` maps to "already taken" (409), `isQueryTimeout` to 503 with its own `QUERY_TIMEOUT` code, and `isConnectionError` to 503 via `databaseErrorInterpreter`.
- Repositories (account, addresses, cart, inventory, notifications, orders, payments): the file says repositories use `isDuplicateKey`, for example as a retry signal on a racing upsert. It does not say which repository uses which check.
- The remaining neighbors (`error-handling.ts`, `idempotency.ts`, `lease.ts`, and the account export/oauth, invoicing numbering and tasks system services) are linked through the dependency graph. The file itself does not describe how they use it.

## Notes
- All checks take `unknown` and are safe on any caught value, including non-objects.
- Matching is by error `code` or `name`, never `instanceof`. `mongodb` is a transitive dependency of more than one package, so `instanceof` against the wrong copy would silently miss.
- The `isConnectionError` name-based matching follows the same convention as `isPermanentConnectError` in `runtime/database.ts`.
- The buffering-timeout case relies on a message substring, because Mongoose gives that error no dedicated class. It is the same bare `MongooseError` used for programmer errors.
- The file deliberately does not list who calls `isDuplicateKey`, since such a list goes stale.
