---
source: src/modules/zammad/tests/harness.ts
source_sha256: 9680c7c96c2392dc8daa58ba0a47321b46cf0aaa2731da04c7ffde42613314bb
context_sha256: 8c8cf6367cc0dde760ef3a9fb7c5e5c578e59613c39ec0084392fb09608898d5
generated_at: 2026-12-14T15:10:46.971253+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/harness.ts

## Purpose
Shared setup for the Zammad integration tests. It starts a Zammad stub server for each test case, points the module at it through environment variables, registers the enabled modules, and tears everything down so any in-flight hand-over finishes before the database is wiped.

## Key elements
- `useZammad(options?)`: call once at the top level of a test file, after `setupTestDb()`.
  - `beforeEach` starts the stub with `startZammadStub(options)`. It sets `NODE_ZAMMAD_URL`, `NODE_ZAMMAD_API_TOKEN`, `NODE_ZAMMAD_GROUP` (`'Support'`) and `NODE_SUPPORT_EMAIL` (`'desk@example.com'`) via `setEnvironment`. It then calls `resetDomainEvents()` and `registerModules(enabledModules)`.
  - `afterEach` awaits `zammadService.settleHandovers()`, calls `resetDomainEvents()`, and stops the stub.
  - It returns a getter for the current case's `ZammadStub`.
  - `options.fieldsExist: false` simulates a Zammad that `zammad:setup` was never run against.
- `makeDue()`: sets `nextAttemptAt` to `new Date(0)` on every `zammadContactModel` document, so waiting messages are due immediately, as if their backoff had passed.
- `eraseAccount(userId)`: hard-deletes a user with `userService.removeById(userId, true, callerContextAs('admin'))`. This goes through the real erasure cascade, the same path the purge job uses.

## Relationships
- `src/kernel/events.ts`: `resetDomainEvents` clears event subscriptions before registration and again at teardown.
- `src/kernel/registry.ts`: `registerModules` registers the modules. The module's own `onRegistered` installs the port.
- `src/modules.ts`: `enabledModules` is the list passed to `registerModules`.
- `src/modules/zammad/services/index.ts`: supplies `zammadService`, whose `settleHandovers()` is awaited in teardown.
- `src/modules/zammad/model.ts`: `zammadContactModel` is the model `makeDue` updates.
- `src/modules/users/index.ts`: supplies `userService`, which `eraseAccount` uses.
- `src/modules/users/services/index.ts`: the users module's services, a neighbor in the dependency graph.
- Integration tests (`customer-mapping`, `dedup`, `erase-job`, `erase-race`, `export`, `fallback`, `handover`, `personal-data`): these suites share this setup.
- It also imports `@tests/callers`, `@tests/environment` and `@tests/zammad-stub` for caller contexts, environment setup and the stub.

## Notes
- `useZammad` uses `beforeEach` and `afterEach`, so it must run at file top level (no `describe` needed) and after `setupTestDb()`.
- Teardown settles hand-overs before the stub stops, so a hand-over that was nudged can finish before the database is wiped.
- The returned getter uses a non-null assertion, which is safe only because `beforeEach` runs before any case reads it.
