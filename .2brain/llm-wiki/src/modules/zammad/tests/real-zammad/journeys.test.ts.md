---
source: src/modules/zammad/tests/real-zammad/journeys.test.ts
source_sha256: ae43a45f6046990b1a24d55d20453d6374b339e1ae90738999cb58aed35fdf85
context_sha256: d78769c7fb3b7c3b13ed27e4bf7deac9e183825b1d20c82c03e637c4f8f31853
generated_at: 2026-12-14T15:14:26.361527+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/real-zammad/journeys.test.ts

## Purpose
End-to-end journey tests for the Zammad module run against a **real** Zammad instance. The app, database and module run in-process, and only Zammad is real. The stub used by the integration suites cannot show whether Zammad keeps what the module sends or truly deletes what it is asked to delete, so this file covers that. Journeys: `POST /tasks` hand-over, a signed-in sender, an email-check catch (filed closed and tagged), and the hard delete of an account followed through Zammad's Data Privacy task.

## Key elements
- **`jest.mock` of `mailer`**: replaces `enqueueEmail` with `mockEnqueueEmail`, so the cases can assert that no to-do mail was sent.
- **`zammad` / `integration` / `run`**: the booted Zammad (`realZammad()`), the adapter settings for the integration user, and a random 8-character suffix that keeps this run's addresses apart from earlier runs on the same Zammad.
- **Setup hooks**:
  - `beforeAll` calls `ensureTicketFields` with admin settings.
  - `beforeEach` calls `markGroupsVerified`, then `pointModuleAt(zammad)`, `registerAllModules()` and `mockEnqueueEmail.mockClear()`.
  - `afterEach` calls `zammadService.settleHandovers()`.
  - `setupTestDb()` gives a fresh database per case.
- **`ticketsOf(email)`**: finds the Zammad customer by address and returns `{ customerId, ticketIds }`. Throws if there is no customer.
- **`describe('POST /tasks with Zammad on')`**:
  - Anonymous submission: 202, one ticket with our custom fields, an HTML-escaped article, a 24-hex `request_ref` dedup stamp, no local task, no `zammadContactModel` row, no mail.
  - A verified signed-in sender: tickets are linked to the account (`account_link`, `sender_verified`), and the customer is reused and recorded in `zammadCustomerModel`.
  - A stored mapping pointing at a stranger's customer: the ticket is filed under the verified address and the mapping is rewritten.
  - An email-check catch (`NODE_ANTIBOT_EMAIL_POLICY: 'disposable'`): the ticket is closed and tagged `SPAM_TAG`, with no local task and no mail.
- **`Footprint` / `footprintOf(email)`**: adds a customer article with an attachment, then reads back the customer, ticket, article and attachment ids.
- **`answersFor(footprint)`**: reports what Zammad answers for the user, the ticket and the file. `GONE` is the expected result after erasure: user `undefined`, ticket 404, file 500.
- **`describe('the hard delete of an account')`**: sets up three customers (account mapped to a customer, account found only by address, and an unrelated bystander). It then calls `eraseAccount` for the first two. After that it sweeps `zammadEraseJobModel` pending jobs for up to 12 minutes, waiting for Zammad's Data Privacy tasks. The rest of this test is not shown in the source I was given.

## Relationships
- `tests/support/api.ts`, `tests/support/http.ts` and `tests/support/environment.ts` supply the HTTP client (`api()`) and `setEnvironment`.
- `src/infrastructure/adapters/mailer.ts` is mocked, so tests can assert that no mail is enqueued.
- `src/modules/tasks/index.ts` and `src/modules/tasks/services/index.ts` drive submissions (`taskService`) in the signed-in and email-check cases. `src/modules/tasks/tests/factories.ts` provides `findAllTasks`, used to check that no local task exists.
- `src/modules/users/tests/factories.ts` provides `createUser`.
- `src/modules/zammad/client.ts` supplies direct Zammad API reads (`findUsersByEmail`, `searchAllTickets`, `listArticles`, `getTicketTags`, `downloadAttachment`, `getUser`, `SPAM_TAG`).
- `src/modules/zammad/model.ts` supplies the Mongo models (`zammadContactModel`, `zammadCustomerModel`, `zammadEraseJobModel`).
- `src/modules/zammad/repository.ts` supplies `markGroupsVerified` and `upsertCustomer`.
- `src/modules/zammad/services/index.ts` supplies `zammadService` (`settleHandovers`), and `src/modules/zammad/services/setup.ts` supplies `ensureTicketFields`.
- `src/modules/zammad/tests/harness.ts` supplies `eraseAccount`.
- `src/modules/zammad/tests/real-zammad/support.ts` supplies the real-Zammad helpers (`realZammad`, `settingsFor`, `pointModuleAt`, `registerAllModules`, `readTicket`, `addArticle`, `makeUser`, `statusOf`, `pause`).

## Notes
- Cases must wait for `settleHandovers()` before reading Zammad, since hand-overs are asynchronous.
- `markGroupsVerified` stands in for the marker `zammad:setup` leaves, which the erase hook and the retention check rely on. It is re-applied for each case because the database is fresh each time.
- Zammad runs Data Privacy tasks on a ten-minute scheduler, so the delete journey can take several minutes.
- `GONE` expects 500 for a deleted ticket's attachment (observed on Zammad 7.2.3). Exact statuses are asserted so a 403 or a dropped connection is not mistaken for "gone".
- Test addresses are made unique per run with `run`, since the Zammad instance may hold data from earlier runs.
