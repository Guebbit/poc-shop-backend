---
source: src/modules/zammad/tests/integration/customer-mapping.test.ts
source_sha256: 30c12992a9b8e4a4bdd59a9be06de8c1ea53f24b8b188061de4e033eecc5e5d0
context_sha256: 95e05f7e17fa1975157cd9d389e771602ce4cdbde529c84bf8f52d66488e4468
generated_at: 2026-12-14T15:11:00.145177+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/customer-mapping.test.ts

## Purpose
Integration tests for which Zammad customer a submitted ticket is attributed to. A guest is keyed by the typed address alone. An account is linked only under the "signed-in-sender rule": the sender is signed in, and the typed address is the account's verified address.

## Key elements
- `zammad` — `useZammad()` handle to the stub Zammad instance for the running test case. It exposes `tickets`, `users` and `addUser`.
- `send(email, subjectId?)` — helper that calls `taskService.submit` with a fixed subject and message, then awaits `zammadService.settleHandovers()` so the ticket has reached the stub.
- `jest.mock` of `@infrastructure/adapters/mailer` — replaces `enqueueEmail` with a resolved mock.
- `setupTestDb()` — sets up the test database.
- Test cases in `describe('the signed-in-sender rule')`:
  - A verified account that types its own address gets `sender_verified: true` and an `account_link`. A `zammadCustomerModel` mapping is stored from the user to the Zammad customer.
  - A second message again sends `customer_id: 'guess:<email>'` and never a `customer` property. It reuses the same Zammad customer, and the mapping count stays at 1.
  - A stale mapping that points at a stranger's Zammad id (seeded with `upsertCustomer`) is ignored. The ticket lands on a different customer, the stranger is left unchanged, and the mapping is rewritten to the customer actually used.
  - An unverified account gets `sender_verified: false`, no `account_link` and no mapping.
  - A signed-in sender who types a different address gets `sender_verified: false` and no mapping.
  - A guest gets `customer_id: 'guess:<email>'`, `sender_verified: false` and no mapping.

## Relationships
- `src/modules/tasks/index.ts` exports `taskService`, which `send` uses to submit the message. `src/modules/tasks/services/index.ts` is the tasks module's service layer.
- `src/modules/zammad/services/index.ts` exports `zammadService`, which `send` uses to wait for the Zammad handover to settle.
- `src/modules/zammad/model.ts` exports `zammadCustomerModel`, which is queried to check the stored user-to-Zammad-customer mappings.
- `src/modules/zammad/repository.ts` exports `upsertCustomer`, which seeds a stale mapping.
- `src/modules/zammad/tests/harness.ts` exports `useZammad`, which provides the Zammad stub that the assertions inspect.
- `src/modules/users/tests/factories.ts` exports `createUser`, which creates verified and unverified users.
- `tests/support/setup-test-db.ts` provides `setupTestDb`, the database lifecycle.

## Notes
- Tickets are sent to Zammad with `customer_id: 'guess:<email>'`, which is built from the address and not from a stored Zammad id. The mapping follows the customer Zammad actually used.
- Verification is set via `verifiedAt: new Date()` in `createUser`.
