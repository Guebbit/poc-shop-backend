---
source: tests/integration/ephemeral-mongod.test.ts
source_sha256: d68206997d64e9ea86d6093254b463dc6ea1d8015e66518b08731ef1d856da4b
context_sha256: 3c5d9a45cf7ae02696026d35642d1f5f98b61bebddff518e9e0e8f16f9fd7df8
generated_at: 2026-12-14T15:37:24.358635+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/ephemeral-mongod.test.ts

## Purpose
Jest tests for the port-race handling in `startInProcessMongod`. When the `mongodb-memory-server` library picks a port that another process takes before the server binds, the adapter retries once. These tests check the retry, the give-up path, and that unrelated errors are not retried.

## Key elements
- `PORT_TAKEN`: an `Error('Port "41035" already in use')`, standing in for the library's port-conflict rejection.
- `fakeServer`: a minimal stand-in exposing only `getUri()` (returns `mongodb://127.0.0.1:1/`) and `stop()`, the two members the adapter reads.
- `afterEach`: calls `jest.restoreAllMocks()` so spies don't leak between tests.
- Test cases in `describe('startInProcessMongod port race')`:
  - **retries once and returns the second server**: `MongoMemoryReplSet.create` rejects with `PORT_TAKEN`, then resolves with `fakeServer`. Expects `started.uri` to equal the fake URI and `create` to be called 2 times.
  - **exits when the retry fails too**: `create` always rejects with `PORT_TAKEN`, and `process.exit` is mocked. Expects 2 `create` calls and `exit` called with `1`.
  - **does not retry another failure**: `create` rejects with `Error('boom')`, and `process.exit` is mocked. Expects only 1 `create` call.

## Relationships
- Imports `startInProcessMongod` from `@scenarios/support/ephemeral-mongod` (`scenarios/support/ephemeral-mongod.ts`), the unit under test. It is called with `undefined` as its argument and returns an object with a `uri`.
- Imports `asStub` from `@tests/stub` (`tests/support/stub.ts`) to cast `fakeServer` to `MongoMemoryReplSet` for the mocked `create` result.

## Notes
- `MongoMemoryReplSet.create` from `mongodb-memory-server` is spied on, so no real mongod is started.
- `process.exit` is mocked to a no-op, so `startInProcessMongod` returns normally in the failure tests and can be awaited. The tests assert only the `exit(1)` call and the `create` call counts, not the function's return value in those cases.
- Only the port-in-use error is retried. Any other error fails on the first attempt.
