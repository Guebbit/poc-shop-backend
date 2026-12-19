---
source: src/infrastructure/persistence/mongo-errors.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:05:49.845241+00:00
=======
generated_at: 2026-12-19T06:14:37.163645+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/mongo-errors.ts

## Purpose
<<<<<<< HEAD
Small set of predicates that classify Mongo/Mongoose failures by driver-level facts (error code or name). They let repositories and the HTTP error interpreter make these checks without reaching into the HTTP layer for something that is really a driver concern.

## Key elements
- `isDuplicateKey(error)`: true when `error.code === 11000` (E11000, a unique index refused the write). It checks the code, not the message, because the message names the index and would break on a rename.
- `isQueryTimeout(error)`: true when `error.code === 50` (`MaxTimeMSExpired`, a query killed at its `maxTimeMS`). The code is checked rather than using `instanceof`.
- `isConnectionError(error)`: true when the database was unreachable, as opposed to a request the server understood and refused. It matches by `.name` against `MongoServerSelectionError`, `MongooseServerSelectionError`, `MongoNetworkError`, `MongoNotConnectedError` and `MongoNetworkTimeoutError`. It also matches a bare `MongooseError` whose message contains `"buffering timed out"`.
- Private constants: `MAX_TIME_MS_EXPIRED`, `CONNECTION_ERROR_NAMES`, `BUFFERING_TIMEOUT_MESSAGE`.

## Relationships
- `src/infrastructure/http/errors.ts`: the file's own docs say its interpreters use these checks. `isDuplicateKey` maps to "already taken" (409). `isQueryTimeout` maps to 503 with a `QUERY_TIMEOUT` code. `isConnectionError` maps to 503, via `databaseErrorInterpreter`.
- Repositories, such as the one the docs describe using `isDuplicateKey` as a retry signal on a racing upsert: the doc comment deliberately does not list callers. The graph neighbors include the account, addresses, cart, inventory, notifications and payments repositories and `src/infrastructure/persistence/lease.ts`.

## Notes
- All three functions accept `unknown`, since a caught rejection can be any value, and they return `false` for non-matching shapes.
- Checks use error codes or names, never `instanceof`. `mongodb` can be a transitive dependency of more than one package, so an `instanceof` against the wrong copy would silently miss. A comment says `isPermanentConnectError` in `runtime/database.ts` matches by name for the same reason.
- The buffering-timeout case relies on a message substring, because Mongoose throws a plain `MongooseError` with no dedicated class. A change to Mongoose's wording would break it.
- The doc comment on `isDuplicateKey` says the caller list is left out on purpose, because it goes stale.
=======
Predicates for classifying Mongo/Mongoose write and connection failures as driver-level facts. Repositories and the HTTP error interpreter can use them without depending on the response layer. All of them accept `unknown`, because a caught rejection can be any value.

## Key elements
- `isDuplicateKey(error)`: true when the error's `code` is `11000` (E11000, a unique index refused the write). It checks the code rather than the message, because the message names the index and would break if the index were renamed.
- `isQueryTimeout(error)`: true when `code` is `50` (`MaxTimeMSExpired`, a query killed at its `maxTimeMS`). The HTTP layer answers it with 503 and its own `QUERY_TIMEOUT` code.
- `isConnectionError(error)`: true when no database server was reachable. It matches `name` against a set of driver and Mongoose names: `MongoServerSelectionError`, `MongooseServerSelectionError`, `MongoNetworkError`, `MongoNotConnectedError` and `MongoNetworkTimeoutError`. It also matches a bare `MongooseError` whose message contains `buffering timed out`.
- `MAX_TIME_MS_EXPIRED`, `CONNECTION_ERROR_NAMES` and `BUFFERING_TIMEOUT_MESSAGE`: private constants backing the checks above.

## Relationships
- `src/infrastructure/http/errors.ts` uses these checks in its interpreters. Duplicate key maps to 409 ("already taken"), and connection errors map to 503 through `databaseErrorInterpreter`. The code comments say query timeouts get 503 with `QUERY_TIMEOUT`.
- Repositories and persistence code use `isDuplicateKey`. The file's comments give one example: treating it as a retry signal on a racing upsert. They deliberately do not list callers.
- `tests/unit/infrastructure/persistence/mongo-errors.test.ts` is the unit test for this file.
- The other graph neighbors (`src/app/error-handling.ts`, `src/infrastructure/http/middlewares/idempotency.ts`, `src/infrastructure/persistence/lease.ts`, `src/modules/account/repository.ts`, `src/modules/account/services/export.ts`, `src/modules/account/services/oauth.ts`, `src/modules/webhooks/services/publish.ts`) are related through the dependency graph. The file itself does not describe how they use it.

## Notes
- Errors are matched by `code` or `.name`, never `instanceof`. `mongodb` is a transitive dependency of more than one package, so an `instanceof` check against the wrong copy would silently miss. A comment points to `isPermanentConnectError` in `runtime/database.ts` as using the same by-name technique.
- Mongoose's buffering timeout has no dedicated class. It is a bare `MongooseError`, so the check relies on the message text `buffering timed out`. That makes it the most fragile check in the file.
- Connection errors are meant to be "no server reachable" cases, never request-shape problems. A `MongooseError` with any other message returns false.
>>>>>>> core
