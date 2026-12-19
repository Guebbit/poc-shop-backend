---
source: tests/support/setup-test-db.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:41:35.724555+00:00
=======
generated_at: 2026-12-19T06:32:47.083894+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/support/setup-test-db.ts

## Purpose
<<<<<<< HEAD
Provides a single call, `setupTestDb()`, that registers the Jest lifecycle hooks any Mongo-touching test suite needs. Each suite gets its own database on the run's shared in-memory mongod. That database is empty at the start of every `it()`, and background outbox work is drained so it can't leak across tests or files.
=======
Provides a single call, `setupTestDb()`, that installs the Jest hooks every Mongo-backed test suite needs. It gives each test file its own database on the run's shared in-memory mongod and guarantees the database is empty at the start of every `it()`. It also drains background outbox work so nothing leaks between tests or past teardown.
>>>>>>> core

## Key elements
- `setupTestDb()` is the only export. It registers four hooks:
  - `beforeAll(connect)` connects to the test database.
<<<<<<< HEAD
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
=======
  - `beforeEach(clearAll)` wipes all collections before each test.
  - `afterEach(settleOutboxNudges)` waits for outbox relay passes to finish after each test.
  - `afterAll(() => settleOutboxNudges().then(disconnect))` settles the outbox one last time, then disconnects.

## Relationships
- It imports `connect`, `disconnect` and `clearAll` from `./database`, which owns the actual connection and cleanup.
- It imports `settleOutboxNudges` from `src/kernel/outbox.ts`. A write that announces an event starts a background relay pass that runs listeners, and this function waits for those passes to settle.
- The neighboring test files call it to get this lifecycle: `src/modules/access/tests/integration/access.test.ts`, the account contract tests (`account-view`, `api`, `code-delivery`, `lifecycle`, `login-paths`, `oauth`, `reauth`, `session-view`, `two-factor`) and the account integration tests (`auth-events`, `auth-hardening`, `auth-races`, `auth-storage`).

## Notes
- Call it once at the top level of a test file, not inside a `describe`. Otherwise the hooks only wrap that block.
- Wiping per test rather than per file avoids order dependence. Tests can assert absolute counts, such as `toHaveLength(2)`.
- Hook order matters. The `afterEach` drain is declared first so it runs before the test file's own `afterEach`, which unregisters listeners (jest-circus runs `afterEach` in declaration order). Without the drain, a relay pass could write into the next test's wiped database, outlive the file's `resetDomainEvents`, or touch the client after `disconnect`.
- It seeds no data. Tests create what they need through a module's own factories file (`tests/factories.ts` within that module).
>>>>>>> core
