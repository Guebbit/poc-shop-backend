---
source: src/modules/zammad/tests/integration/dedup.test.ts
source_sha256: 3322647d726747ca270b09fde8f20a500e75e188ba87bb87864d6e0ef7229034
context_sha256: 41bc74e36d447709467a9ff3986fc215e92f2c89b5e34f9eaebab01aa3085cd4
generated_at: 2026-12-14T15:11:08.715413+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/dedup.test.ts

## Purpose
Integration tests for the Zammad handover's de-duplication guarantee: one message yields one ticket, even when an attempt's outcome is unknown (timeout, 5xx, lost answer). Before creating anything, a retry first looks up the ticket by `request_ref`. The tests run against a stubbed Zammad and a real test database.

## Key elements
- `setupTestDb()` – sets up the test database for the suite.
- `jest.mock('@infrastructure/adapters/mailer')` – stubs `enqueueEmail` so no mail is sent.
- `zammad` (`useZammad()`) – accessor for the stub Zammad of the running test case.
- `submit()` – helper. It submits one message via `taskService.submit`, then calls `zammadService.settleHandovers()`. The caller queues a failing first attempt beforehand.
- `searches()` – helper that returns the stub's recorded `POST /tickets/search` requests.
- Test groups:
  - **an unclear outcome**:
    - Lost answer: the retry searches once and adopts the existing ticket, and the contact row is deleted.
    - Unclear flag: it survives a definite 422 refusal, so attempt 3 still searches first.
    - Lapsed lease: a claim that takes over a lapsed lease is treated as unclear and adopts a ticket made by a "dead" process.
    - Post-creation failure: when `repository.deleteContactById` fails after the ticket was made, the row is marked unclear and the retry adopts the ticket.
    - Empty lookup: when the search finds nothing, the retry creates the ticket.
  - **a lookup Zammad answers loosely**: when search ignores its conditions, only a ticket whose `request_ref` matches is adopted. Another message's ticket is left alone and a new one is created.
  - **a refusal**: after a definite refusal (422) the row has `unclear: false`, no search is made, and the retry just creates the ticket.
  - **a Zammad that never ran the setup**: if the `request_ref` attribute is missing, `logger.error` is called with a message mentioning `request_ref`.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`.
- `../harness`: provides `useZammad` (the stub, with `misbehave`, `searchQuirks`, `addTicket`, `attributes` and `requests`) and `makeDue` (makes pending rows due for the sweep).
- `taskService` (`src/modules/tasks`): entry point for submitting a message.
- `zammadService` (`../../services`): `settleHandovers()` and `sweepContacts()` are the code under test.
- `zammadContactModel` (`../../model`): the tests read contact rows (`attempts`, `unclear`, `state`, lease fields) and update them directly.
- `repository` (`../../repository`): `deleteContactById` is spied on to simulate a failure after ticket creation.
- `logger` (`src/infrastructure/adapters/logger.ts`): `error` is spied on for the missing-`request_ref` case.

## Notes
- `misbehave(...)` queues the stub's failures in order, one per attempt. For example, `503` then `422` produces a refused second attempt.
- A successful handover leaves no contact row, so tests assert `countDocuments()` is `0`.
- The search body is expected to be `ticket.request_ref` `is` a 24-hex-character value with `limit: 5`.
- The lapsed-lease test fakes the dead process by pushing a ticket into `zammad().tickets` and rewriting the row's `leaseToken`, `leaseExpiresAt` and `nextAttemptAt`.
