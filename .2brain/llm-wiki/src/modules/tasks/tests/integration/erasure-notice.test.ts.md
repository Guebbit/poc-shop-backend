---
source: src/modules/tasks/tests/integration/erasure-notice.test.ts
source_sha256: adf0ccedd71bb2eee6975f6d74d067bf6c21a4c0e4632fef485155c6f48df22c
context_sha256: 853e5fd715dd5c7a03a5bae1970eee0784dda21476459bb62d54a0dd17a87016
generated_at: 2026-12-14T14:28:18.469155+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/erasure-notice.test.ts

## Purpose
Integration test proving that when an account erasure deletes a user's contact messages (tasks), the support mailbox is told exactly once, identifying the deleted messages by `[#ref]` only. Erasure is driven through the real erasure paths of the `users` module, so the test shows the notice survives the transaction and the deferred step.

## Key elements
- `mockEnqueueEmail`: the mocked `enqueueEmail` from the mailer adapter (`jest.mock` replaces the module). It stands in for the mail queue, and tests assert on what was enqueued.
- `messageFrom(userId, email, subject)`: creates a task through `taskService.create`, attached to the given account. The body is a fixed private message.
- `notices()`: filters the mock's calls to those using the `tasks.erasure-notice` template.
- `doors`: four erasure paths, run through `describe.each`:
  - an admin hard-deleting via `userService.removeById(..., true, callerContextAs('admin'))`
  - the scheduled purge, via `eraseAsScheduled`
  - the inactivity reaper, via `eraseAsInactive`
  - the erasure ledger replayed, via `accountUserService.eraseAgain` with `systemCallerContext('User')`
- Per-door cases:
  - Two messages are created, then the account is erased. The test expects no tasks to remain and exactly one notice. The notice subject must contain both `[#ref]` values (built with `taskRef`). The serialized envelope and data must not contain the user's email, the subject text, message content or username. The recipient must be `desk@example.com`.
  - An account with no messages sends no notice.
- Help-desk case: when `registerContactDelivery` reports `mailboxIsHelpdesk: () => true`, the tasks are still deleted but no notice is sent, because it would arrive as a ticket. Cleanup calls `registerContactDelivery(undefined)`.

## Relationships
- `src/infrastructure/adapters/mailer.ts`: mocked, so the test observes `enqueueEmail` calls.
- `src/kernel/events.ts`, `src/kernel/registry.ts`, `src/modules.ts`: `resetDomainEvents()` runs before and after each test, and `registerModules(enabledModules)` re-registers the module handlers each time. This wiring is what lets the erasure events reach the tasks module.
- `src/kernel/permissions.ts`: provides `systemCallerContext` for the ledger replay.
- `tests/support/callers.ts`: provides `callerContextAs('admin')`.
- `src/modules/tasks/services/index.ts`, `src/modules/tasks/emails.ts`, `src/modules/tasks/contact-delivery.ts`: provide `taskService`, `taskRef`, and `registerContactDelivery` (which sets the help-desk behavior).
- `src/modules/tasks/tests/factories.ts`: provides `findAllTasks`.
- `src/modules/users/index.ts`, `src/modules/users/model.ts`, `src/modules/users/services/index.ts`, `src/modules/users/friends/account.ts`, `src/modules/users/tests/factories.ts`: provide `userService`, `UserDocument`, `accountUserService`, and the `createUser`, `eraseAsInactive` and `eraseAsScheduled` helpers.

## Notes
- `setupTestDb()` provides the database. `setEnvironment({ NODE_SUPPORT_EMAIL: 'desk@example.com' })` sets the support address before each test.
- The privacy assertion is the core check. The notice may carry refs but nothing that identifies the user or reveals the content of the messages.
