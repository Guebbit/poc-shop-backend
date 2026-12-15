---
source: tests/unit/infrastructure/http/middlewares/rate-limit-store-clear.test.ts
source_sha256: 9123c023df868e08f8fdcd46681d481ea3ea4256370eb07655518cf697fd0012
context_sha256: 2fdb97d5d21b83fa062e8fe8311e2d720b3fadafe1197cc8e3fee815dc8c703e
generated_at: 2026-12-14T16:22:41.180704+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/rate-limit-store-clear.test.ts

## Purpose
Unit tests for `clearRateLimitCounters`, the function the e2e reset uses so rate-limit budgets spent during a test run don't outlive the reset data. The tests check that the clear is scoped to the limiter's own key prefix (never a flush), that it reports one of three statuses, and that the short-lived Redis client is always closed.

## Key elements
- `calls`: per-test record of the SCAN `MATCH` patterns requested, the key batches passed to `DEL`, and how many times `close()` was called.
- `connectError`: when set by a case, makes the fake client's `connect()` reject.
- `fakeClient()`: node-redis stand-in with `on`, `connect`, `scanIterator`, `del`, `close` and `destroy`. `scanIterator` is an async generator yielding two batches: `['rate-limit:auth:a', 'rate-limit:payments:b']` and then an empty one.
- `jest.mock('redis', ...)`: `createClient` returns the fake client.
- `jest.mock('@infrastructure/adapters/logger', ...)`: stubs `warn`, `error` and `info`.
- Test cases:
  - Deletes only keys matching `rate-limit:*` and returns `{ status: 'cleared', deleted: 2 }`.
  - Closes the client it opened (`closed === 1`).
  - With an `undefined` URL, returns `{ status: 'not-configured', deleted: 0 }` and performs no SCAN.
  - When `connect()` rejects with `ECONNREFUSED`, resolves `{ status: 'unreachable', deleted: 0 }` rather than rejecting, and still closes the client.

## Relationships
Tests `clearRateLimitCounters` from `src/infrastructure/http/middlewares/rate-limit-store.ts`, imported via the `@infrastructure` alias. Only the `redis` client factory and the logger are mocked, so the real function runs against the fake client.

## Notes
- The `scanIterator` fake is deliberately an async generator, since `scanIterator` is an `AsyncIterable` in node-redis. An ESLint `require-await` suppression documents this.
- The empty second SCAN batch is there to show that empty batches don't produce a `DEL` call: only one `DEL` is expected.
- `beforeEach` resets `calls` and `connectError`.
