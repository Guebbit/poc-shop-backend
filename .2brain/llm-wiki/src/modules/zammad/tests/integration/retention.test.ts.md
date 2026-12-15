---
source: src/modules/zammad/tests/integration/retention.test.ts
source_sha256: fd0e2647cfaa0bf74b2ae23d84a9263b4ff2b01cd74639a2c94f7a31947e9c62
context_sha256: c710daffc5b6ee6e21469af85d0872c8768bbd7496c627bc9421d62b8272a310
generated_at: 2026-12-15T06:36:15.602572+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/retention.test.ts

## Purpose
Integration tests for the `reap:zammad-retention` daily job. They check which Zammad tickets and customers the job files privacy-deletion tasks for, and which it leaves alone. The tests run the job through the declared `zammadJobs` entry against a stubbed Zammad.

## Key elements
- `run()`: finds the job named `reap:zammad-retention` in `zammadJobs` and runs it. It throws if the job isn't declared.
- `filed()`: returns `[deletable_type, deletable_id]` for every privacy task the stub recorded.
- `daysAgo(days)` / `DAY_MS`: build ISO timestamps relative to now.
- `zammad = useZammad()`: handle to the per-test stub (`addUser`, `addTicket`, `privacyTasks`, `privacyTaskOutcome`, `searchQuirks`, `requests`).
- `beforeEach`: mocks `logger.info` and calls `markGroupsVerified(new Date())`, which simulates a completed `zammad:setup`.
- Test groups:
  - **tickets**: deleted by last customer contact (`last_contact_customer_at`, not an agent's later reply), falling back to creation date, whatever the state. A ticket already queued gets no second task.
  - **before zammad:setup confirmed the groups**: no customers are reaped and the run rejects with an error matching `zammad:setup`. Due tickets are still filed.
  - **customers**: a customer created before the cutoff with no tickets is filed for deletion. The local `zammadCustomerModel` mapping is dropped for reaped customers and kept for spared ones. Agents, admins and mixed-role users are never filed.
  - **suspected spam**: a ticket tagged `suspected-spam` is filed after 30 days, and a younger one is not.
  - **a Zammad that misreads the search**: with `ignoreConditions`, the job re-checks age and tags itself. With `ignorePaging` on tickets or users, the run rejects with `does not page`. On the ticket list, nothing is filed.
  - **a large backlog**: 250 stale tickets are all read and filed, with no page cap.
  - **the module off**: with `NODE_ZAMMAD_URL` unset, no requests are made.

## Relationships
- `../../jobs` supplies `zammadJobs`, the job under test.
- `../../model` supplies `zammadCustomerModel` (checked for mapping removal) and `zammadSetupModel` (cleared to simulate the unconfirmed setup).
- `../../repository` supplies `markGroupsVerified` and `upsertCustomer`, used to seed state.
- `../harness` supplies `useZammad`, the stubbed Zammad server.
- `@modules/users/tests/factories` supplies `createUser`, which creates the local users for the account-mapping test.
- `@tests/setup-test-db` supplies `setupTestDb()`, the test database.
- `@tests/environment` supplies `setEnvironment`, used to switch the module off.
- `@infrastructure/adapters/logger` supplies the logger whose `info` is silenced.

## Notes
- `jest.restoreAllMocks()` runs in `afterEach`, so the logger spy is recreated for each test.
- Retention-window tests use ages of 800 to 900 days, and the spam threshold is 30 days. The exact window comes from the job's configuration, not from this file.
- Several tests assert that the job never trusts Zammad's search results. It re-checks ages and tags, and it fails the run instead of acting on a list it couldn't read in full.
