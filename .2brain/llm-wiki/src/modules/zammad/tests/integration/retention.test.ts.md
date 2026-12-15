---
source: src/modules/zammad/tests/integration/retention.test.ts
generated_at: 2026-12-14T15:13:16.526507+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/retention.test.ts

## Purpose
Integration tests for the `reap:zammad-retention` job, the daily pass declared in `zammadJobs`. The tests run the job against a stubbed Zammad and check which GDPR-style deletion tasks (privacy tasks) it files. They cover tickets, customers, suspected-spam tickets, a Zammad that misreads searches, large backlogs, and the module being switched off.

## Key elements
- `setupTestDb()` / `useZammad()`: set up the test DB and return an accessor for the stub of the running case. The stub provides `addUser`, `addTicket`, `privacyTasks`, `privacyTaskOutcome`, `searchQuirks` and `requests`.
- `beforeEach` / `afterEach`: mock `logger.info` and call `markGroupsVerified(new Date())`, which simulates a completed `zammad:setup`. `jest.restoreAllMocks()` runs after each test.
- `daysAgo(days)` / `DAY_MS`: build ISO timestamps relative to now.
- `run()`: finds the job named `reap:zammad-retention` in `zammadJobs` and calls `job.run()`. It throws if the job is not declared.
- `filed()`: returns the `[deletable_type, deletable_id]` pairs of every task filed.
- Test groups:
  - **tickets**:
    - Deletion is based on the customer's last contact (`last_contact_customer_at`), not an agent's later reply, and it ignores ticket state.
    - Without any contact, the ticket's creation date is used.
    - A ticket that already has a queued task gets no second task.
  - **before zammad:setup confirmed the groups**: after `zammadSetupModel.deleteMany({})`, no customers are reaped and the run rejects with an error matching `/zammad:setup/`. Due tickets are still filed.
  - **customers**:
    - A customer is deleted if they were created before the cutoff and have no ticket left.
    - A reaped customer's `zammadCustomerModel` mapping is dropped, and a spared customer's mapping is kept (set up via `upsertCustomer` and `createUser`).
    - Users with the Agent role, including those who are also Customers, are never deleted.
  - **suspected spam**: a ticket tagged `suspected-spam` is deleted after 30 days. Younger tagged tickets and old untagged tickets are left alone.
  - **a Zammad that misreads the search**:
    - With `ignoreConditions`, the job re-checks age and tags itself rather than trusting the search results.
    - With `ignorePaging`, the run fails with `'does not page'` for both tickets and users, and no tasks are filed for tickets.
  - **a large backlog**: 250 stale tickets all get tasks, so paging has no cap and stops at a short page.
  - **the module off**: with `NODE_ZAMMAD_URL` unset (via `setEnvironment`), the job makes no requests to Zammad.

## Relationships
- `../../jobs`: supplies `zammadJobs`, the job under test.
- `../../model`: `zammadCustomerModel` (account mapping) and `zammadSetupModel` (the setup confirmation) are queried and cleared.
- `../../repository`: `markGroupsVerified` and `upsertCustomer` seed state.
- `../harness`: `useZammad` provides the Zammad stub.
- `src/modules/users/tests/factories.ts`: `createUser` creates local users for the mapping test.
- `tests/support/setup-test-db.ts` and `tests/support/environment.ts`: provide DB setup and the `setEnvironment` override.
- `src/infrastructure/adapters/logger.ts`: its `logger` is imported so `logger.info` can be spied on and silenced.

## Notes
- Test users default to the Customer role. Only tests that need other roles pass `roles` explicitly.
- Failure cases assert that the run rejects, not that it completes partially.
