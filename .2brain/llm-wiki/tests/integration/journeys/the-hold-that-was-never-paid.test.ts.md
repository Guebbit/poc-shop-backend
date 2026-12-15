---
source: tests/integration/journeys/the-hold-that-was-never-paid.test.ts
source_sha256: 7e97537adc47132d5593cedbfe408088905c9a29fdd83a3b98607d16428e697c
context_sha256: e847ac28500fd177576c2f45a3605c9dd23be6c48f7741cde3cd4fdc5cd12465
generated_at: 2026-12-14T15:41:18.103020+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/the-hold-that-was-never-paid.test.ts

## Purpose
An end-to-end journey test for the reservation sweep. An order reserves stock when placed. If payment never arrives, the `sweep:reservations` job must release the stock, cancel the order and email the shopper. Two variants are covered: an abandoned 3-D Secure card challenge, and an unsent bank transfer.

## Key elements
- `HOUR_MS`: one hour in milliseconds, used to jump past the 168 h transfer hold.
- `awaiting(staff)`: calls `GET /payments` filtered by `displayStatus: 'incomplete'` and `method: 'bank_transfer'`. It parses the response with `ListPayments200Response` and returns the `orderId`s.
- `describe('an abandoned 3-D Secure challenge')`:
  - Places a 2-unit order, opens a payment intent and confirms it with `pm_card_authentication_required`.
  - Checks stock is `{onHand: 10, reserved: 2}`.
  - Advances the clock 16 minutes (past the 15-minute card hold) and drains `sweep:reservations`.
  - Asserts the order is `canceled`, stock is `{onHand: 10, reserved: 0}`, the ledger is `['expire', 'reserve']`, and one `orders.order-hold-expired` mail was sent.
- `describe('a bank transfer nobody sent')`:
  - Places a 1-unit order with `paymentMethod: 'bank_transfer'` and checks it appears in the awaiting list.
  - Advances 169 hours and drains the sweep.
  - Asserts the order is `canceled`, the awaiting list is empty, stock is released, the ledger is `['expire', 'reserve']`, and one `payments.transfer-expired` mail was sent.
- `beforeEach(useOutboxMail)` and `afterEach` with `jest.useRealTimers()`.

## Relationships
- `setup-test-db.ts`: `setupTestDb()` sets up the database for the suite.
- `factories.ts` (products): `createProduct` seeds a product with 10 on hand.
- `http.ts`: provides `api`, `authenticateAs` (admin) and `loginBearer`.
- `clock.ts`: `freezeDate` and `advanceDate` control time.
- `drain.ts`: `drain` runs queued jobs, either all of them or the named `sweep:reservations` job.
- `journey-orders.ts`: provides `newShopper`, `placeOrder`, `openIntent`, `confirmCard`, `orderOf`, `stockOf` and `ledgerOf`.
- `journey-mail.ts`: `useOutboxMail` and `mailsTo` capture and inspect sent emails.
- `body-of.ts`: `bodyOf` validates the response body against a schema.
- `contract.ts`: imported for its side effects (`@tests/contract`).
- `api.ts`: not imported by name; the file reaches the API through `http.ts`.

## Notes
- Advancing the clock lapses the access tokens, so the test calls `loginBearer` again for both the owner and staff after the sweep. The module header states this.
- Both tests call `freezeDate()` first and rely on `afterEach` to restore real timers.
- The ledger order `['expire', 'reserve']` is asserted as returned by `ledgerOf`. Its ordering semantics are not visible in this file.
