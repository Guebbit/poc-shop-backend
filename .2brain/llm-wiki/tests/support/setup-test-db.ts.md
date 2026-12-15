---
source: tests/support/setup-test-db.ts
generated_at: 2026-12-14T16:05:55.454081+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/setup-test-db.ts

## Purpose
Provides a single `setupTestDb()` helper that registers the Mongo database lifecycle hooks for a test suite. It gives each suite its own database on the run's shared in-memory mongod, empty at the start of every `it()`, and makes sure background outbox work is drained so it can't leak across tests or past disconnect.

## Key elements
- `setupTestDb()` — the only export. When called, it registers four Jest hooks:
  - `beforeAll(connect)` — connects to the test database.
  - `afterEach(settleOutboxNudges)` — waits for in-flight outbox relay passes after each test.
  - `afterAll(() => settleOutboxNudges().then(disconnect))` — drains once more, then disconnects.
  - `beforeEach(clearAll)` — wipes the database before every test.

## Relationships
- Imports `settleOutboxNudges` from `src/kernel/outbox.ts`. It uses it to wait for the background relay pass that a write announcing an event starts.
- Imports `connect`, `disconnect` and `clearAll` from the sibling `./database` module.
- Called by the integration and contract test files that touch Mongo, including:
  - `src/modules/access/tests/integration/access.test.ts`
  - The account contract tests (`account-view`, `api`, `code-delivery`, `lifecycle`, `login-paths`, `oauth`, `reauth`, `session-view`, `shop`, `two-factor`).
  - The account integration tests (`auth-events`, `auth-hardening`, `auth-races`).

## Notes
- Call it once at the top level of a test file, not inside a `describe`. Otherwise the hooks only wrap that block.
- The database is wiped per test, not per file. This avoids order dependence, so tests can assert absolute counts such as `toHaveLength(2)`.
- The `afterEach` drain is declared before the test file's own `afterEach`. jest-circus runs `afterEach` hooks in declaration order, so the drain finishes before the file unregisters its listeners.
- It seeds no data. Tests create what they need through each module's own `tests/factories.ts` (a per-module file, not a single shared one).
- Without the drain, a relay pass could write into the next test's wiped database, outlive the file's `resetDomainEvents`, or touch the client after `disconnect`.
