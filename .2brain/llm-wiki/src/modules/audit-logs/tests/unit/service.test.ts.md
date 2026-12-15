---
source: src/modules/audit-logs/tests/unit/service.test.ts
source_sha256: d599de3a1d0aa7e1d5ba07568f37eebfe3b094f12e6b71f29fb8efc318df6713
context_sha256: bab48e29f9b84d85a2a6fa5d7ba176fcc78c6e47856d40f15ca3cf0326e67ffa
generated_at: 2026-12-14T12:15:40.621355+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/tests/unit/service.test.ts

## Purpose
Unit tests for `auditLogService` (`src/modules/audit-logs/service.ts`). They cover the deliberate failure asymmetry between its two functions. `record` is fail-open: it swallows write errors into a log line and never throws. `search` is fail-closed: a failed read propagates to the caller. The repository and logger are mocked, because a real repository can't be made to fail on demand.

## Key elements
- **`jest.mock('@modules/audit-logs/repository')`**: replaces the repository with `create` and `search` as `jest.fn()`, and `AUDIT_SORT` as `{ timestamp: -1, _id: -1 }`. `windowScope` and `flagScope` are real implementations, not stubs. This lets the tests check that the service hands `since`, `until` and `flag` to the scope builders.
- **`jest.mock('@infrastructure/adapters/logger')`**: replaces `logger` with `warn`, `error` and `info` mocks.
- **`mockedRepository` / `mockedLogger`**: typed `jest.Mocked` handles to those mocks.
- **`makeEntry(overrides)`**: builds a valid `AuditEntry`, and each case overrides only the field it tests.
- **`readCounter()`**: reads `auditSinkFailuresTotal` back through prom-client (`.get()`), so the test checks the value in the registry rather than a local tally.
- **`describe('auditLogService.record')`** checks that:
  - the entry is passed to `create` unchanged;
  - `record` returns `undefined`, so callers can't await it;
  - a rejected write doesn't throw and is logged with `logger.warn` (`message: 'audit entry not persisted'`, `action`, and the original `Error` under `error`);
  - the failure counter increments by 1 on a failed write and stays unchanged on a successful one;
  - no `unhandledRejection` fires on failure;
  - the warning names the failing action.
- **`describe('auditLogService.search')`** checks that:
  - filters, an empty scope and `AUDIT_SORT` are passed to `repository.search`, and the result is returned as-is;
  - `since` becomes `{ timestamp: { $gt } }` in the scope;
  - `until` becomes `{ timestamp: { $lte } }`;
  - both bounds combine into one `timestamp` object;
  - `flag` becomes `{ 'metadata.<flag>': true }`;
  - a rejected read propagates and `logger.warn` is not called.

## Relationships
- **`src/modules/audit-logs/service.ts`**: the unit under test, imported via a relative path.
- **`src/modules/audit-logs/repository.ts`**: fully mocked, except that the `windowScope`/`flagScope` mock implementations reproduce its scope-fragment shape.
- **`src/infrastructure/adapters/logger.ts`**: mocked so the tests can assert on `warn` calls.
- **`src/modules/audit-logs/metrics.ts`**: `auditSinkFailuresTotal` is used unmocked, so the counter assertions run against the real prom-client counter.
- **`src/modules/audit-logs/model.ts`**: supplies the `AuditLogDocument` type for `create` resolutions.
- **`src/infrastructure/observability/audit.ts`**: supplies the `AuditEntry` type.
- **`src/types/index.ts`**: supplies the `AuditEntryItem` type for the empty page fixture.
- **`tests/support/stub.ts`**: `asStub<T>()` casts partial objects to the document type.

## Notes
- `record` is fire-and-forget, so the tests wait two `await Promise.resolve()` ticks before asserting on the log or counter. The unhandled-rejection test waits a `setImmediate` instead.
- Because the counter is read from the real registry and never reset, the tests compare `before` with `before + 1` (or `before`) instead of asserting absolute values.
- The error is logged as the `Error` object, not its message. The test comment says `redactFormat`/`serializeError` handle it downstream.
- The `since` and `until` tests rely on the scope being merged after `buildWhere`, so the bounds stay `Date`s instead of being coerced by `Number()`.
- There are no `beforeEach` mock resets in this file. Each case sets its own mock return values.
