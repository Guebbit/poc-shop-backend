---
source: tests/fuzz/negative.fuzz.test.ts
source_sha256: b6b1072ca658437bc689e4269ecd6954ad7c1cfdd81d766419e0587d9f7780ce
context_sha256: f10d3bff472ac5bd79d6c440ec9edb4e9f4e8b469d82a80fe02eed37770666e6
generated_at: 2026-12-14T15:32:53.428880+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/fuzz/negative.fuzz.test.ts

## Purpose
Negative fuzzing of the HTTP API: for every spec operation with a path or query parameter, one parameter at a time is replaced by a spec-invalid or hostile value. It complements the valid-value fuzzer (`endpoints.fuzz.test.ts`) and the 422 body sweeps. It asserts that nothing answers 5xx, and that a 4xx is returned when the parameter's schema is closed (enum, number, boolean, contract id).

## Key elements
- `SEED`: read from `RANDOM_DATA_SEED`, or randomly rolled; it is printed to the console so a failing run can be reproduced.
- `NEVER_LEGAL`: values no closed schema accepts (NUL byte, SQL and NoSQL injection strings, path traversal, a script tag, an emoji, a right-to-left override, a 5000-character string).
- `EDGE_VALUES`: values a loose schema may accept or refuse (empty, blank, `-1`, `1e999`, `NaN`, `null`, and others). Only "no 5xx" is demanded of these.
- `Target`: a parameter to attack (`kind` is `path` or `query`, plus `name` and `closed`).
- `isClosed(node)`: true for a contract id, an enum, or an integer, number or boolean type.
- `targetsOf(operation)`: builds the `Target` list from an operation's path and query parameters.
- `ATTACKABLE`: operations from `listOperations()`, excluding multipart ones and those with no targets.
- `attackedUrl(...)`: builds the URL with one parameter replaced by an encoded hostile value. Query parameters are appended, and path parameters replace their template segment.
- `describe('negative fuzzing')`: a sanity test that more than 20 attackable operations exist and at least one target is closed. This keeps the suite from passing while testing nothing.
- `describe.each(ATTACKABLE)`: per operation, authenticates as `admin`, seeds a world, builds the URL and a body arbitrary, then runs a `fast-check` async property. The property picks a target and a value, sends the request, and checks that the status is below 500 and that the response matches the contract. It also checks that a `NEVER_LEGAL` value on a closed target did not return a status below 400.
- `describe('query-string shapes no schema describes')`: sends odd query strings (`a[$ne]=1`, repeated keys, a bare `%`, a bad percent-escape and others) to every GET operation that has query parameters. It asserts that none answers 5xx, and that more than 5 such operations exist.

## Relationships
- `tests/support/spec-walk.ts`: `listOperations`, `Operation` and `SchemaNode` supply the operation list and schemas.
- `tests/support/spec-world.ts`: `seedWorld`, `buildUrl` and `requiredHeadersOf` build valid URLs and headers.
- `tests/support/spec-arbitraries.ts`: `bodyArbitraryFor` generates request bodies.
- `tests/support/spec-ids.ts`: `isContractId` marks id parameters as closed.
- `tests/support/http.ts`: `api` and `authenticateAs` make the requests.
- `tests/support/response-contract.ts`: `assertResponseMatchesContract` checks every response.
- `tests/support/setup-test-db.ts`: `setupTestDb` sets up the test database.
- `tests/support/knobs.ts`: `FUZZ_RUNS_PER_OPERATION` sets the number of runs.
- `tests/support/file-sandbox.ts`: `emptyFileSandbox` clears files after each test.
- `src/modules/account/services/export.ts`: `settleInlineExports` runs in `afterEach`, because a request that starts an export writes its file after the 202.
- `src/infrastructure/runtime/readiness.ts`: `markServerListening()` is called at load, because `GET /readyz` would otherwise return 503 under test.
- `tests/support/api.ts` is listed as a neighbor but is not imported directly here.

## Notes
- `@modules/browser` is mocked so PDF rendering returns a stub buffer, the same as in the valid-value fuzzer.
- Only values in `NEVER_LEGAL` are checked for the 4xx requirement. `EDGE_VALUES` are checked only for no 5xx and contract conformance.
- Multipart operations are skipped.
- The request body, if the operation has one, is a valid sample from the body arbitrary. Only the path or query parameter is made hostile.
- Each per-operation test has a 120 s timeout, and `fast-check` runs with `endOnFailure: true`.
- Rerun a failure with `RANDOM_DATA_SEED=<seed>`.
