---
source: tests/integration/journeys/the-hold-that-was-never-paid.test.ts
source_sha256: f1544e93e176379d26735c833cc0a8397035ad9cfffd896b12217fa9ef0a5d97
context_sha256: 71f188380073b127c176f987519b9d6b6d2319f55f9be49a031dec8e0ad6d7b7
generated_at: 2026-12-19T12:35:59.208993+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/the-hold-that-was-never-paid.test.ts

## Purpose
An integration "journey" test covering unpaid order holds. An order reserves stock when placed. If payment never arrives, the reservation sweep must release the stock, cancel the order, and notify the shopper. It covers two variants: an abandoned 3-D Secure card challenge and a bank transfer that was never sent.

## Key elements
- **`setupTestDb()` and `beforeEach` hooks**: set up the test database, seed starting tax rates (`seedStartingRates`) and route mail through the outbox (`useOutboxMail`). `afterEach` restores real timers with `jest.useRealTimers()`.
- **`HOUR_MS`**: constant of 3,600,000 ms, used to advance the clock in hours.
- **`awaiting(staff)`**: helper that calls `GET /payments` with `displayStatus=incomplete` and `method=bank_transfer`. It parses the response with `ListPayments200Response` and returns the order IDs.
- **`describe('an abandoned 3-D Secure challenge')`**:
  - Places a 2-unit order, opens a payment intent and confirms it with `pm_card_authentication_required`. Before the sweep it asserts stock is `{ onHand: 10, reserved: 2 }`.
  - Advances the clock 16 minutes (the card hold is 15) and drains `sweep:reservations`.
  - Asserts the order is `canceled`, stock is `reserved: 0`, the ledger is `['expire', 'reserve']`, and exactly one `orders.order-hold-expired` mail went to the shopper.
- **`describe('a bank transfer nobody sent')`**:
  - Places a 1-unit order with `paymentMethod: 'bank_transfer'` and drains the queue. Before the sweep it asserts the order appears in `awaiting`.
  - Advances the clock 169 hours (the transfer hold is 168 h) and drains `sweep:reservations`.
  - Asserts the order is `canceled`, `awaiting` is empty, stock is back to `reserved: 0`, the ledger is `['expire', 'reserve']`, and exactly one `payments.transfer-expired` mail was sent.

## Relationships
- `src/modules/products/tests/factories.ts`: `createProduct` creates the product before each test.
- `src/modules/tax-rules/tests/factories.ts`: `seedStartingRates` seeds tax rates before each test.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the database lifecycle.
- `tests/support/http.ts`: `api`, `authenticateAs` and `loginBearer` make HTTP requests and sign users in.
- `tests/support/clock.ts`: `freezeDate` and `advanceDate` control time.
- `tests/support/drain.ts`: `drain` runs queued jobs, including the named `sweep:reservations`.
- `tests/support/journey-mail.ts`: `useOutboxMail` and `mailsTo` capture and filter sent mail.
- `tests/support/journey-orders.ts`: `newShopper`, `placeOrder`, `openIntent`, `confirmCard`, `orderOf`, `stockOf` and `ledgerOf` drive and inspect the order flow.
- `tests/support/body-of.ts`: `bodyOf` parses a response against a schema.
- `tests/support/contract.ts`: imported for its side effects (`@tests/contract`).
- `tests/support/api.ts`: no direct use is visible in this file's content.

## Notes
- Advancing the clock lapses the access tokens, so the tests sign in again with `loginBearer` after the sweep. A staff token is also obtained beforehand for the pre-sweep assertions.
- Each test calls `freezeDate()` first, and `afterEach` switches back to real timers.
- The ledger order `['expire', 'reserve']` is asserted as returned by `ledgerOf`. The file does not state whether that order is newest-first.
