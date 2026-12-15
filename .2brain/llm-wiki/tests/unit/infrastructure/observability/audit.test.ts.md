---
source: tests/unit/infrastructure/observability/audit.test.ts
source_sha256: 85d88829dfeaa6ee0d3b85c9cf9f622fff9239747b3ea6c13a5a4af6198b1f22
context_sha256: 935e705b1a4c52e4a6f50a1be49d30fb5459ad9598379c9bdfbb2190b5dd1038
generated_at: 2026-12-14T16:27:34.606545+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/observability/audit.test.ts

## Purpose
Jest unit tests for the audit-event emitter in `@infrastructure/observability/audit`. They cover how events become log lines and persisted entries, how the sink is invoked, how request context is extracted, and how the actor role is resolved. `auditLogger` is spied on, so nothing is written to disk.

## Key elements
- **Module-level setup**
  - `SAMPLE_ACTION` is `coreAuditActions.SECURITY_FORBIDDEN`. `OTHER_SAMPLE_ACTION` is `SECURITY_REAUTH_REQUIRED`. Both are app-tier actions, so no domain module has to be present.
  - `jest.spyOn` mocks `auditLogger.log` and `auditLogger.warn`.
- **`coreAuditActions`**: checks the three core-owned strings: `security.unauthorized`, `security.forbidden` and `security.rate_limit_hit`.
- **`emitAuditEvent`**
  - Logs at `info` for a success outcome and `warn` for a failure outcome, including `security.unauthorized` events.
  - Passes all event fields through to the logger, including `targetType`, `targetId`, `traceId` and `metadata`.
- **`recordAudit`**: with an `undefined` caller context (a background job), it emits nothing. Neither the sink nor the logger is called.
- **`registerAuditSink`**
  - The sink receives the emitted entry.
  - Credential-like metadata keys such as `token` and `password` (including nested ones) become `[REDACTED]`. Other keys and the raw `ip` are kept.
  - The entry's `timestamp` is a `Date`, and its `level` is derived from the outcome.
  - A no-op sink still lets the log line be written.
  - A throwing sink does not propagate. The log line is written, then `auditLogger.warn('audit.sink.failed', { error })` is called with the original `Error` object.
- **`extractRequestContext`**: returns `ip`, `userAgent` and `requestId`. Missing fields come back `undefined`. `traceId` is `undefined` in tests because no OTel span is active.
- **`buildAuditEvent`**
  - `clientRequestId` is merged into `metadata`. No `metadata` property is added when the caller sent none.
  - Default `actorRole` is `anonymous` for a caller with no id, `user` for an authenticated caller holding only some keys, and `admin` for a caller holding every key its scope declares.
  - Tests for the `system` actor start at the end of the visible content, and the rest of the file is not covered here.

## Relationships
- `src/infrastructure/observability/audit.ts` is the module under test. It provides `buildAuditEvent`, `emitAuditEvent`, `extractRequestContext`, `recordAudit`, `recordAuditLine`, `registerAuditSink`, `coreAuditActions` and the `AuditEvent` and `AuditEntry` types.
- `src/infrastructure/adapters/logger.ts` supplies `auditLogger`, whose `log` and `warn` are spied on to assert levels, event arguments and sink-failure reporting.
- `tests/support/callers.ts` supplies `callerContextAs`, `strangerCaller` and `testCallerContext`, the fixture callers used for the role and request-context cases.

## Notes
- The sink is held in a module-level closure. The `recordAudit` and `registerAuditSink` suites therefore reset it with `afterEach(() => registerAuditSink(() => {}))`, so a sink from one test cannot receive the next test's events.
- `jest.clearAllMocks()` runs in `beforeEach`, so each case starts with fresh call counts.
- Comments in the file explain the design reasons behind several assertions:
  - The timestamp is a `Date` so the TTL index and the `timestamp: -1` sort work on a real BSON date.
  - A broken sink must never turn a request into a 500.
  - Admin role detection depends on `unrestricted` being carried on `Caller`.
