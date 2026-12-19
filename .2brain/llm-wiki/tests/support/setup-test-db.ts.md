---
source: tests/support/setup-test-db.ts
generated_at: 2026-12-19T12:41:01.919161+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/setup-test-db.ts

## Purpose
Provides a single call, `setupTestDb()`, that registers the Jest lifecycle hooks every Mongo-backed test suite needs. Each test file gets its own database on the run's shared in-memory mongod, and that database is empty at the start of every `it()`. Tests can therefore assert absolute counts and don't depend on execution order.

## Key elements
- `setupTestDb()` is the only export. It registers four hooks:
  - `beforeAll(connect)` connects to the test database.
  - `beforeEach(clearAll)` wipes all collections before each test.
  - `afterEach(settleOutboxNudges)` drains background outbox relay work after each test.
  - `afterAll(() => settleOutboxNudges().then(disconnect))` drains once more, then disconnects.

## Relationships
- It imports `connect`, `disconnect` and `clearAll` from `./database`, which does the actual connection management and cleanup.
- It imports `settleOutboxNudges` from `@kernel/outbox`. That function waits for the background relay passes that a write announcing an event starts.
- The listed `access`, `account-tasks` and `account` integration and contract test files are its consumers. They call it once at the top level of the file.

## Notes
- Call it at the top level of a test file, not inside a `describe`. Otherwise the hooks only wrap that block.
- Wiping per test, not per file, prevents order dependence. A suite that leaves rows behind would break when someone adds a case above it or uses `it.only`.
- The outbox drain exists so a relay pass can't write into the next test's wiped database, outlive the file's `resetDomainEvents`, or touch the client after `disconnect`.
- Hook order matters. `afterEach(settleOutboxNudges)` is declared first because jest-circus runs `afterEach` hooks in declaration order. The drain therefore finishes before the file's own `afterEach` unregisters listeners.
- It seeds nothing. Tests create their data through each module's own `tests/factories.ts`, so each case shows its own dependencies.
