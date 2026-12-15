---
source: tests/support/setup-test-db.ts
generated_at: 2026-12-15T06:41:35.724555+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/setup-test-db.ts

## Purpose
Provides a single call, `setupTestDb()`, that registers the Jest lifecycle hooks any Mongo-touching test suite needs. Each suite gets its own database on the run's shared in-memory mongod. That database is empty at the start of every `it()`, and background outbox work is drained so it can't leak across tests or files.

## Key elements
- `setupTestDb()` is the only export. It registers four hooks:
  - `beforeAll(connect)` connects to the test database.
  - `afterEach(settleOutboxNudges)` drains background outbox relay passes after each test.
  - `afterAll(() => settleOutboxNudges().then(disconnect))` drains one last time, then disconnects.
  - `beforeEach(clearAll)` wipes the database before each test.

## Relationships
- It imports `connect`, `disconnect` and `clearAll` from `./database`, which handle the actual connection and cleanup.
- It imports `settleOutboxNudges` from `@kernel/outbox` (`src/kernel/outbox.ts`). That function waits for the background relay passes started by event-announcing writes.
- The listed account and access test files are its consumers: the contract tests, `auth-events`, `auth-hardening`, `auth-races`, and the `access` integration test. They call `setupTestDb()` to get the database lifecycle.

## Notes
- Call it once at the top level of a test file, not inside a `describe`. Otherwise the hooks only wrap that block.
- The database is wiped per test, not per file. This prevents order dependence, so tests can assert absolute counts such as `toHaveLength(2)`.
- Nothing is seeded. Tests create their own data through a module's own `tests/factories.ts` (each module has its own, not a shared one).
- The outbox drain `afterEach` is declared before the file's own hooks on purpose. jest-circus runs `afterEach` in declaration order, so the drain finishes before the file's `afterEach` unregisters listeners.
- Without the drain, a relay pass could write into the next test's wiped database, outlive the file's `resetDomainEvents`, or touch the client after `disconnect`.
