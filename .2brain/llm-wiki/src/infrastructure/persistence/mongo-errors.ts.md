---
source: src/infrastructure/persistence/mongo-errors.ts
generated_at: 2026-12-19T11:04:32.329686+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/mongo-errors.ts

## Purpose
Small set of predicates that classify Mongo/Mongoose write and connection failures as driver-level facts. Repositories and the HTTP error interpreter can use them without depending on the response layer. Each predicate takes an `unknown` caught rejection and returns a boolean.

## Key elements
- `isDuplicateKey(error)`: true when the error's `code` is `11000` (E11000, a unique index refused the write). It checks the code, not the message, because the message names the index and would break if the index were renamed.
- `isQueryTimeout(error)`: true when the `code` is `50` (`MaxTimeMSExpired`, a query killed at its `maxTimeMS`). The HTTP layer answers it with 503 and its own `QUERY_TIMEOUT` code.
- `isConnectionError(error)`: true when the database was unreachable, as opposed to a request the server understood and refused. It matches on `error.name` against a set: `MongoServerSelectionError`, `MongooseServerSelectionError`, `MongoNetworkError`, `MongoNotConnectedError` and `MongoNetworkTimeoutError`. It also matches a bare `MongooseError` whose message contains `buffering timed out`. The HTTP layer answers this with 503 rather than 500.

## Relationships
- `src/infrastructure/http/errors.ts`: its interpreter uses these checks. The source comments say duplicate-key maps to "already taken" (409), and that `databaseErrorInterpreter` answers connection errors with 503.
- Repository modules (`account`, `addresses`, `cart`, `inventory`, `notifications`, `orders`, `payments`) and other persistence and service neighbors (`lease.ts`, `numbering.ts`, and so on) are in the graph as related files. The source comments say a repository reads duplicate-key as a retry signal on a racing upsert. The file deliberately does not list its callers.

## Notes
- Detection avoids `instanceof`. Connection errors are matched by `.name` because `mongodb` is a transitive dependency of more than one package, so an `instanceof` against the wrong copy would silently miss. Duplicate-key and timeout errors are matched by numeric `code`.
- The buffering-timeout case has no dedicated class. It is a plain `MongooseError`, so the message text is the only way to tell it apart from programmer-error throws of the same class.
- `isDuplicateKey` and `isQueryTimeout` do not check the error's type beyond it being a non-null object with a `code` property.
- The connection-error check follows the same name-based approach as `isPermanentConnectError` in `runtime/database.ts`, according to the source comments.
