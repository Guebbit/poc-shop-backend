---
source: src/modules/zammad/tests/integration/erase-race.test.ts
source_sha256: a3240bbdea3d1049a5cf063d0073fd01df8d4792ac5a8ab203d235ff46e012e1
context_sha256: f91f4dd94e614449e5e3a0f461ca079cabc3d2cf93751ddb347f951ba674f3c6
generated_at: 2026-12-14T15:11:33.782500+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/erase-race.test.ts

## Purpose
Integration test suite for the "erasure race" in the Zammad hand-over: a user account is erased while its contact message is being sent to Zammad. The ticket and the customer Zammad created exist, but the row that would map them is gone, so the hand-over writes an erase job instead of a mapping. The tests check that the right Zammad data is cleaned up, and that nothing belonging to someone else is.

## Key elements
- `setupTestDb()` and `useZammad()` — set up the test database and a per-case Zammad stub (`zammad()`). The stub offers `onCreate` hooks, `misbehave({ kind: 'lose-answer' })`, `refusePrivacyTasks(status)`, and inspectable `tickets`, `users` and `privacyTasks`.
- `beforeEach` — calls `markGroupsVerified(new Date())` so that erasing a verified address leaves a job naming it. It also mocks `logger.warn`.
- `afterEach` — calls `jest.restoreAllMocks()`.
- Test cases in `describe('the erasure race')`:
  - **Erased during create** — maps nothing, and the sweep deletes the customer and ticket the create made. The erase jobs name that customer.
  - **Stranger's address** — a signed-in sender typed someone else's email. The customer and ticket are left alone, no privacy task is filed, and `logger.error` is called with `zammadCustomerId`.
  - **Guest message under the erased account's verified address** — the customer is deleted.
  - **Erased between claim and sender lookup** — the user lookup is wrapped to erase the account on its first call. No ticket, customer or contact row remains.
  - **Unclear earlier attempt, then erasure before retry** — after a lost answer, a Zammad `Ticket` privacy task is filed for that ticket and the row is deleted.
  - **Another runner settled the row (lapsed lease)** — with a live account, or a guest with no erase job naming the address, no erase job is queued and the customer survives.
  - **Zammad refuses the deletion task (503)** — `sweepContacts()` resolves to 1. The ticket stays, and the row stays `pending` with `attempts: 2` and `unclear: true`.

## Relationships
- Imports `taskService` from `src/modules/tasks` and calls its `submit` to start a hand-over.
- Imports `userService` from `src/modules/users` and spies on its `getById` to simulate erasure mid-pass or a missing account.
- Uses `zammadService` from `src/modules/zammad/services` (`settleHandovers`, `sweepErasures`, `sweepContacts`) as the code under test.
- Reads and writes through `zammadContactModel`, `zammadCustomerModel` and `zammadEraseJobModel` from `model.ts`. It also uses the repository helpers `markGroupsVerified` and `deleteContactById` from `repository.ts`.
- Uses `eraseAccount`, `makeDue` and `useZammad` from `../harness`.
- Creates users with `createUser` from `src/modules/users/tests/factories.ts`.
- Spies on `logger` (`src/infrastructure/adapters/logger.ts`).
- Uses `setupTestDb` from `tests/support/setup-test-db.ts`.

## Notes
- Races are simulated deterministically. Either an `onCreate` hook erases the account or deletes the contact row mid-create, or `userService.getById` is wrapped to erase the account on its first lookup.
- The "another runner settled the row" cases simulate a lapsed lease by deleting the contact row inside the create hook.
