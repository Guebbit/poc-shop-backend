---
source: src/modules/zammad/tests/integration/fallback.test.ts
source_sha256: ace07774818e03ec046b0da3b164e17206921a208f8823c1ab3f10b7370a2232
context_sha256: a0360b3423126a76316e1a417f222c1f827d33f1eb83bdc395583fed5c6925be
generated_at: 2026-12-14T15:12:03.433785+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/fallback.test.ts

## Purpose
Integration tests for the Zammad hand-over fallback. When Zammad refuses a contact message, the message waits and is retried with backoff. On the last retry (`NODE_OUTBOX_MAX_ATTEMPTS` is set to `2` in these tests) it falls back to "basic mode": a to-do task, a link-only mail, and a content-free tombstone row. The tests check that nothing is lost before that point and that no private content leaks afterwards.

## Key elements
- **`mockEnqueueEmail`**: a Jest mock of `enqueueEmail` from the mailer adapter. The tests use it to assert which mail template and envelope were enqueued.
- **`zammad()`**: the per-test Zammad stub from `useZammad()`. It offers `refuseAll`, `misbehave`, `recover`, `onCreate` and `requests`.
- **`submitWhileDown()`**: makes Zammad refuse everything with 503, submits a privacy-category message through `taskService.submit`, and calls `zammadService.settleHandovers()`.
- **`describe('a failed hand-over')`**:
  - The row stays `pending` with `attempts: 1`, keeps its message, and gets a future `nextAttemptAt`. No task is created.
  - `sweepContacts()` returns 0 and sends no requests before the backoff has passed.
- **`describe('after the last retry')`**:
  - **Fallback outcome**:
    - After the last sweep, a `new` task with the original fields exists.
    - The row becomes `fell_back` with no message or email in it.
    - `countFallbackTombstones()` returns 1.
    - A `tasks.contact-waiting` mail goes to `desk@example.com` with `noReplyTo: true`, no `replyTo`, and none of the sender's email or message text. No `tasks.contact` mail is sent.
  - **Reminder**: `taskService.mailMainMailbox(id, 'overdue')` for a fallback task is also link-only.
  - **Erasure racing the last attempt**: no task is filed if the row is deleted during the final create. No task is filed either if the user account is erased between the last failure and the fallback (the users service lookup is spied on to simulate this).
  - **Unreachable Zammad for an erased account's ticket**: the row stays `pending` with `attempts: 2` and no task is filed. The sweep still completes and returns 1.

## Relationships
- **Harness**: uses `useZammad`, `makeDue` and `eraseAccount` from `../harness`. `makeDue` makes rows due for the next sweep. `eraseAccount` simulates account erasure.
- **Services under test**: `zammadService` (`settleHandovers`, `sweepContacts`) from `../../services`, and `taskService` (`submit`, `mailMainMailbox`) from the tasks module.
- **Persistence**: reads `zammadContactModel` directly. Uses `countFallbackTombstones` from the Zammad repository and `findAllTasks` from the tasks test factories.
- **Users**: `createUser` from the users test factories. `userService` from the users module is spied on to simulate erasure timing.
- **Outbox**: `settleOutboxNudges` from `@kernel/outbox` flushes the follow-up work, such as the fallback mail, before assertions.
- **Infrastructure and setup**:
  - The mailer adapter is mocked.
  - The logger adapter's error output is silenced.
  - `setupTestDb` and `setEnvironment` come from `@tests`.

## Notes
- `jest.restoreAllMocks()` runs after each test, and the mailer mock is cleared before each one.
- The two erasure tests rely on call order: the first users-service lookup is the sender lookup, and later calls are the fallback's own check.
