---
source: src/modules/invoicing/tests/integration/issue-invoice.test.ts
source_sha256: 95809bcf9750445f861232bfffc799944982ca34c9dc0ba4e1b06373cdae8783
context_sha256: 26aba89c2f3e8dd0249889a31c2e4bac748621770cdd5edd0fd2252ce5a236a1
generated_at: 2026-12-19T11:34:16.428897+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/integration/issue-invoice.test.ts

## Purpose
End-to-end integration test for invoice issuance. It checks that an order's `pending → paid` transition is the only thing that freezes an invoice. The tests reach this through `orders`' own `markPaid` and the real `module.ts` event subscription. They never call `issueInvoice` directly, except in the concurrency tests. This means the test also covers the event wiring.

## Key elements
- **Setup**:
  - `setupTestDb()` provides the test database.
  - `seedStartingRates` runs before each test.
  - `registerModules([users, products, inventory, orders, invoicing])` registers the modules before each test.
  - `resetDomainEvents()` runs after each test.
- **`describe('issuing an invoice off ORDER_STATUS_CHANGED')`** holds the scenarios below:
  - **Numbering and encryption**:
    - The invoice gets a number matching `YYYY-NNNNNN` once the order is paid.
    - The billing address is stored encrypted under the invoice's own id, so it is re-encrypted from the order's ciphertext. `decryptInvoiceParty` recovers it.
    - Totals and lines are checked, for example `grandTotal` `'39.80'`.
  - **Buyer address**:
    - A walk-in order with no account (created via `orderService.create` as admin) still gets an invoice, with no `billingAddress`.
    - The invoice bills the billing address, never the shipping one.
    - An order with only a shipping address produces an invoice with no billing address.
  - **VAT**:
    - VAT is rounded once per rate (BR-CO-17). Three 0.10 lines at 22% give 0.05 tax, not 0.06.
    - `rateType` (`zero_rated` or `exempt`) is carried from the order line to the invoice line.
    - A free-only order's shipping VAT uses the order's frozen standard rate (0.22), not a newly added 0.30 rate. This is checked on `taxSummary` and `shippingByRate`.
  - **Sequence and idempotency**:
    - Two invoices in the same year get consecutive sequence numbers.
    - Concurrent `issueInvoice` calls for the same order return the same invoice. The test asserts that no number is burned on the loser, checking `invoiceNumberCounterModel` `seq === 1`.
    - A single `invoice_issued` timeline row is written even under a race.
    - A later re-invoice of an already-invoiced order is the start of another test, but the file is cut off there.

## Relationships
- `@kernel/registry` (`registerModules`) wires the real modules together, and `invoicingModule` supplies the event subscription under test.
- `@kernel/events` (`resetDomainEvents`) clears the event subscriptions between tests.
- `@kernel/outbox` (`settleOutboxNudges`) is imported from the kernel outbox.
- `@modules/orders/friends/payments` (`markPaid`) triggers the status change that the invoicing module reacts to.
- `@modules/orders` (`orderService`) creates the walk-in order.
- `invoicingService` (`../../services`) has `issueInvoice` called directly in the race tests.
- `invoicingRepository` (`findInvoiceByOrderId`) reads back the stored invoice.
- `../../model` provides `invoiceNumberCounterModel`, which is queried for the counter `seq`.
- `../../pii` provides `decryptInvoiceParty`.
- `@domain-primitives/time` (`yearInZone`) with `shopTimezone` from `@modules/shop` computes the counter key.
- Test factories:
  - `../factories` provides `waitForInvoice`.
  - The orders, users, products and tax-rules factories supply fixtures, including `createOrder`, `timelineOf` and `addRate`.

## Notes
- Invoices are issued asynchronously, so tests poll with `waitForInvoice` instead of reading the invoice right after `markPaid`.
- The tax-summary assertions read rows field by field because Mongoose subdocument arrays aren't plain data and `toEqual` trips on them.
- The race tests create the order directly with `status: OrderStatus.paid`, so no event fires. They call `issueInvoice` twice in parallel and rely on the unique index to refuse the second insert.
