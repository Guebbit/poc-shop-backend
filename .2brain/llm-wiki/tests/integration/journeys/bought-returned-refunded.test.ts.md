---
source: tests/integration/journeys/bought-returned-refunded.test.ts
source_sha256: d05b22452345dcdb1efb3c5f6bf4ce4867e009be7bee7905d542d5a9091d959f
context_sha256: e6b70ba59c5c8d8675ef245a0d12b2b38f46ccf5858dd767a102696d17eafeb4
generated_at: 2026-12-14T15:40:35.507877+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/bought-returned-refunded.test.ts

## Purpose
An end-to-end integration "journey" test that drives the HTTP API through a full purchase, partial return, final return and refund. It then checks that `orders`, `payments`, `returns`, `invoicing`, `inventory`, `stats`, `audit-logs` and mail all agree. It asserts cross-module consistency only. Each module's own rules are tested elsewhere. A second journey covers a staff member buying from the shop and refunding their own order.

## Key elements
- **`SHOPPER`**: signup credentials (email, username, password) for the shopper.
- **`salesTotals(bearer)`**: reads `/stats/sales` for 2026-01-01 to 2026-12-31 and returns the first currency's `totals`.
- **Journey 1, "adds up across money, stock, documents, stats, audit and mail"**:
  - Creates two products (20.00 and 30.00, 10 on hand each), signs up, verifies the email from the outbox mail, and logs in.
  - Adds an address, builds a cart (2 × dog food + 1 toy, `standard` shipping), and checks out. Expects a total of 75.00 including 5.00 shipping, with 2 units reserved.
  - Pays by card with `pm_card_visa`.
  - Staff process, ship and deliver the order, which moves stock from reserved to decremented.
  - **`sendBack(lines)`**: a local helper that creates a withdrawal return, approves it if its status is `requested`, receives it as staff, and drains the queue.
  - First return, 1 dog food: refund 20.00 (goods only), stock restored for that unit only, and stats show `unitsReversed: 1`.
  - Second return, the last dog food and toy: refund 55.00 (goods plus shipping).
  - Final assertions:
    - The payment's `amountRefunded` is 75.00, with two succeeded refunds.
    - There is one invoice, and credit notes numbered `2026-000001` and `2026-000002`, in sequence and linked to the refund ids.
    - Audit action counts are `[1, 1, 1, 2, 2]`.
    - Each customer mail was sent once, and `returns.notice` was sent twice per return (two "received" and two "refunded" subjects).
- **Journey 2, "records a staff buyer's refund of their own order as theirs"**: a moderator, who holds `create:Refund`, buys a product through the same flow and refunds their own order. The visible excerpt ends mid-flow, during payment confirmation. Per the module header, the refund goes through and its audit row notes it was their own order.

## Relationships
- `tests/support/setup-test-db.ts`: `setupTestDb()` prepares the test database.
- `tests/support/http.ts`: provides `api()`, `authenticateAs`, `authenticateAsRole` and `loginBearer` for requests and auth.
- `tests/support/body-of.ts`: `bodyOf(response, Schema)` validates responses against generated Zod schemas.
- `tests/support/contract.ts`: imported for its side effects only.
- `tests/support/checkout-as.ts`: `checkoutAs` performs checkout.
- `tests/support/drain.ts`: `drain()` flushes asynchronous work after payment, delivery and returns.
- `tests/support/journey-mail.ts`: `useOutboxMail` (registered in `beforeEach`), `waitForMail` and `mailsTo` inspect mail.
- `tests/support/journey-orders.ts`: `stockOf` and `paymentOf` read inventory and payment state.
- `tests/support/api.ts`: a neighbor, but not directly referenced in the visible content.
- `src/modules/products/tests/factories.ts`: `createProduct` seeds products.
- `src/modules/invoicing/index.ts`: the invoicing module entry point, imported by the test to fetch the invoice directly. Everything else goes through HTTP. `src/modules/invoicing/services/index.ts` is a neighbor but is not directly referenced in the visible content.

## Notes
- The test is order-sensitive. `drain()` calls are required before asserting on stock, mail, credit notes or audit rows.
- Credit note numbers are hard-coded to the year 2026, and the stats query is fixed to 2026. The test will break if the clock or the year changes.
- A return may auto-approve, so `sendBack` only calls approve when the status is `requested`.
- The shipping fee is refunded only when the last units go back.
