---
source: src/modules/zammad/tests/integration/spam-routing.test.ts
source_sha256: d322a1ae7819c7a451953ed45f8b92fba08b82e41fb70f11dd206d592abcddf2
context_sha256: 89cab6072934854d77013f71b8942c4f2695b0334e3a4e48aa2e84f3565c411d
generated_at: 2026-12-14T15:13:32.855194+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/spam-routing.test.ts

## Purpose
Integration test suite for how suspected spam is routed when Zammad integration is enabled. An email-check catch (disposable address) is filed in Zammad already closed, tagged `suspected-spam`, with notifications suppressed, and creates no local to-do. A honeypot catch stays local as a closed spam to-do, as in basic mode. Per the module doc, both reach the visitor as an ordinary `202`.

## Key elements
- `jest.mock('@infrastructure/adapters/mailer', ...)`: replaces `enqueueEmail` with a resolved mock; `mockEnqueueEmail` is cleared before each test and used to assert that no email is sent.
- `setupTestDb()`: sets up the test database.
- `zammad = useZammad()`: accessor for the stub Zammad server of the running test. The tests use its `tickets`, `requests`, `refuseClosedCreate()`, `refuseNextClose(status)` and `misbehave({ kind: 'lose-answer' })`.
- `beforeEach`: clears the mailer mock and sets `NODE_ANTIBOT_EMAIL_POLICY` to `disposable`.
- `submit(email, extra)`: calls `taskService.submit` with a fixed subject and message (optional `website` honeypot field), then `zammadService.settleHandovers()`.
- `describe('an email-check catch')` cases:
  - Filed closed and tagged, with the create request's `suppressNotifications` equal to `'true'`, no local tasks, and no email.
  - When Zammad refuses a create already closed, the ticket is closed in a second call (two `POST /tickets` requests, one ticket).
  - When the answer to the create is lost, the retry finds the ticket: one ticket, tagged once, and no `zammadContactModel` documents left.
  - When closing is refused (422) after the create, the retry finds and closes the existing ticket.
  - A ticket left open by an earlier lost answer is both closed and tagged by the retry.
  - With `NODE_ZAMMAD_URL` unset, it becomes a local task with `TaskStatus.spam` and nothing reaches Zammad.
- `describe('a honeypot catch')`: a submission with `website` set creates a local `TaskStatus.spam` task and no Zammad ticket.
- `describe('an ordinary message')`: filed with state `new`, no tags, and notifications not suppressed.

## Relationships
- `@infrastructure/adapters/mailer`: `enqueueEmail` is mocked to verify spam is never emailed.
- `@modules/tasks` (`taskService`): `submit` is the entry point under test.
- `@modules/tasks/tests/factories`: `findAllTasks` reads local tasks to assert whether any were filed.
- `../../services` (`zammadService`): `settleHandovers()` and `sweepContacts()` drive the handover and retry paths.
- `../../model` (`zammadContactModel`): `countDocuments()` checks that no contact records remain after retries.
- `../harness`: supplies `useZammad` (the stub) and `makeDue`, which is called before `sweepContacts()` in the retry tests.
- `@types`: supplies `TaskStatus`.
- `@tests/setup-test-db` and `@tests/environment`: provide the DB setup and the `setEnvironment` helper.

## Notes
- The retry tests call `makeDue()` and then `zammadService.sweepContacts()` to simulate the later retry sweep.
- The "left open" test relies on combining `refuseClosedCreate()` with `lose-answer` so that an open ticket exists before the sweep. It asserts the state is `new` first.
