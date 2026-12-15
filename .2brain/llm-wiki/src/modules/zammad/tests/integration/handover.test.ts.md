---
source: src/modules/zammad/tests/integration/handover.test.ts
source_sha256: 1efb215361c7358ca2932d255074f98576c9d25812f0c96fe9ec588a4f37cc1f
context_sha256: 4843ae1060258dcb0580fb9a1d065ba83ad8aca6b438e0c415fcde2c5edcfc17
generated_at: 2026-12-14T15:12:18.752532+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/handover.test.ts

## Purpose
Integration test for the Zammad hand-over of contact-form submissions, exercised through public entry points (the `POST /tasks` route, the tasks module's submit service, the sweep job and the sweep service). It checks that with Zammad enabled a submission is answered with `202` and filed as a ticket, that spam stays local, and that with the module inert (no `NODE_ZAMMAD_URL`) the app falls back to the basic to-do plus mail flow.

## Key elements
- **`jest.mock` of the mailer**: replaces `enqueueEmail` with a resolved mock; `mockEnqueueEmail` is used to assert which mail was (not) enqueued.
- **`setupTestDb()`**: sets up the test database for the file.
- **`useZammad()`**: harness returning the stub for the running case. It exposes `tickets`, `requests`, `refuseAll(status)` and `recover()`.
- **`POST /tasks with Zammad on`**:
  - Verifies a `202` response and exactly one ticket after `settleHandovers()`. The ticket carries the title, group `Support`, `customer_id` `guess:<lowercased email>`, `contact_category`, `reference`, `sender_verified: false`, and an HTML article with escaped, `<br>`-converted body.
  - Verifies that `request_ref` is a 24-hex id, that every request carried an authorization header, and that no task, no pending contact row and no mail remain.
  - Verifies the sender name is absent from the ticket body.
  - Verifies that a ticket refused with 503 is created by the sweep job (`zammadJobs[0].run()`) once the stub recovers and `nextAttemptAt` is reset.
- **`spam with Zammad on`**: a submission with the `website` honeypot field makes no Zammad request and is saved as a task with status and resolution `spam`.
- **`with NODE_ZAMMAD_URL unset`**: `setEnvironment` clears the URL.
  - One test shows the task is created, no pending contact exists, no Zammad request is made, and a `tasks.contact` mail goes to `desk@example.com` with `replyTo` set to the sender.
  - Another shows `sweepContacts()` and `sweepProfiles()` both resolve to `0`.

## Relationships
- `tests/support/http.ts` (`api`), `tests/support/setup-test-db.ts` and `tests/support/environment.ts`: provide the HTTP client, the DB lifecycle and the env override.
- `src/modules/zammad/tests/harness.ts` (`useZammad`): the Zammad stub whose captured tickets and requests the tests inspect.
- `src/modules/zammad/services/index.ts` (`zammadService`): `settleHandovers`, `sweepContacts` and `sweepProfiles`.
- `src/modules/zammad/jobs.ts` (`zammadJobs`): the minute sweep, run directly.
- `src/modules/zammad/model.ts` (`zammadContactModel`): the pending-contact collection, counted and updated directly.
- `src/modules/tasks/index.ts` (`taskService`): the submission path used by most cases.
- `src/modules/tasks/tests/factories.ts` (`findAllTasks`): reads tasks for the assertions.
- `src/kernel/outbox.ts` (`settleOutboxNudges`): awaited in the basic-mode case.
- `src/infrastructure/adapters/mailer.ts`: mocked.

## Notes
- The dedup stamp `request_ref` is the pending row's own id, per an inline comment.
- Some tests call the tasks submit service directly rather than the route, and still expect the same hand-over.
- The sweep test forces due-ness by setting `nextAttemptAt` to the epoch.
