---
source: tests/integration/zammad-erasure.test.ts
source_sha256: 9be20e675cf6bb88c0c8e3c83641c357ff5a74210ba7784339765fe5f4f40991
context_sha256: 5b0ee346525d8fc32f87ac3a1cecda08e6183b9410ef098186fbacbe90ada191
generated_at: 2026-12-14T15:53:03.362769+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/zammad-erasure.test.ts

## Purpose
Integration test for how the Zammad help-desk module takes part in account erasure and account export, with the module switched ON. (The module's header notes that `erasure.test.ts` covers the case where it is off.) It exercises the public entry points: hard-deleting a user, the cron sweep, and requesting an export.

## Key elements
- **`beforeEach` / `afterEach`**:
  - Setup creates a temp export directory and starts a Zammad stub.
  - It sets the `NODE_ZAMMAD_*` and `NODE_ACCOUNT_EXPORT_STORE_PATH` environment values, resets domain events, and calls `registerModules(enabledModules)`.
  - Teardown settles inline exports, resets events, stops the stub, and removes the temp directory.
- **`jobState()`**: reads the state of the single `zammadEraseJobModel` document.
- **`exportFor(userId)`**: calls `requestExport`, throws if the request is refused, awaits `settleInlineExports()`, and returns the row from `accountExportRepository.findByUserId`.
- **Erasure test**:
  - A verified user is mapped to Zammad customer 612 via `upsertCustomer`. The stub also holds customer 700 (same email as the user) and an unrelated customer 701.
  - `userService.removeById(..., true, admin)` is called, which should leave exactly one erase job.
  - After `zammadService.sweepErasures()`, the stub's `privacyTasks` must be deletions of User 612 and User 700 only. User 701 must remain, and the job state must be `completed`.
- **Export tests**:
  - **Success:** the export is `ready`, the file in the store directory has `zammad.customers` containing id 612, and the file contains the ticket article text.
  - **Zammad down:** after `zammad.goDown()`, the export status is `failed` and the store directory is empty.

## Relationships
- `@tests/zammad-stub` provides `startZammadStub` and the `ZammadStub` type. It is the fake Zammad server the tests drive (`addUser`, `addTicket`, `goDown`, `privacyTasks`, `users`).
- `src/modules/zammad` (`zammadService`, `zammadEraseJobModel`, `upsertCustomer`) is the module under test.
- `src/modules/users` (`userService`) and `users/tests/factories` (`createUser`) create and hard-delete the user.
- `src/modules/account` (`requestExport`, `settleInlineExports`, `accountExportRepository`) is the export pipeline under test.
- `src/kernel/events` (`resetDomainEvents`) and `src/kernel/registry` (`registerModules`) wire up the module system per case. `src/modules` supplies `enabledModules`.
- `tests/support` helpers supply the database setup, environment overrides, and caller contexts. `callerContextAs('admin')` and `testCallerContext` come from `tests/support/callers.ts`.
- Importing `@tests/http` builds the app for its side effect, which installs the real personal-data sections and erasers.

## Notes
- The side-effect import of `@tests/http` is required for the real erasers and export sections to be registered.
- The erasure test relies on the sweep matching customers both by stored mapping (612) and by verified email (700).
- Export is all-or-nothing: if Zammad is unreachable, no file is left behind.
