---
source: src/modules/invoicing/tests/integration/correct-invoice.test.ts
source_sha256: 7b4fccaea744ee26c8833505c302982bd825982eefb6b78909b2f3b34c0ad999
context_sha256: 2eb9e831c886fc11527e5011df9c2f46904ce96877a9324563562a92861d8763
generated_at: 2026-12-14T12:49:42.825270+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/integration/correct-invoice.test.ts

## Purpose
End-to-end integration test for staff correcting the buyer on an invoiced order. `orders` writes the new billing address and announces it. `invoicing` then cancels the live invoice with a credit note and issues a replacement. Tests go through `orderService.correctBillingAddress` and the real `module.ts` subscription, so the event wiring is covered too. The one exception is the redelivery test, which calls the listener's function directly, twice, with one event id.

## Key elements
- **Setup**: `setupTestDb()`, plus a `beforeEach` that calls `registerModules` with the users, products, inventory, orders and invoicing modules. `afterEach` calls `resetDomainEvents()`.
- **Fixtures**:
  - `BEFORE` is the original address (Mario Rossi, Milano).
  - `AFTER` is the same address as the company "Rossi Srl" with a VAT number.
- **Helpers**:
  - `paidAndInvoiced()` creates a user, a 25.00 product and an order billed to `BEFORE`. It marks the order paid and waits for the invoice.
  - `correct(orderId, address?)` calls `orderService.correctBillingAddress` as an admin caller.
  - `waitForNotes(orderId, count)` polls with `eventually` until the order has that many credit notes.
  - `buyerOf(invoice)` decrypts the invoice's buyer block.
  - `counters()` reads the invoice and credit-note number sequences.
- **Test suite** `correcting the buyer of an invoiced order`. Its cases cover:
  - The data export includes the cancelled invoice, the credit note and the reissued invoice.
  - The correction credit note has no `refundId`, reason `correction` and a total of 25.00. The old invoice becomes `corrected`, and the new invoice is `issued` to the new buyer. The credit note keeps the old buyer. The order timeline gets `billing_corrected` and `invoice_corrected` entries.
  - After a partial refund, only the remainder (20.00) is credited and reissued. The reissued line title names the original invoice and the earlier credit note.
  - A refund made after a correction is credited against the live invoice, with reason `refund`.
  - Correcting an order with no invoice yet issues nothing. The invoice issued later carries the corrected buyer, and no credit notes exist.
  - Two successive corrections give two correction notes and leave statuses `corrected`, `corrected`, `issued`. Only the last invoice is live.
  - A repeated paid event (`invoicingService.issueInvoice`) returns the live invoice and adds none.
  - Redelivering the same correction event (`correctInvoice` with the same key) returns the existing credit note, adds no documents and leaves both counters unchanged. The key equals the `order.billing_corrected` outbox row's `_id`.
  - Two concurrent `correctInvoice` calls on one invoice: exactly one is rejected. The test expects the outbox to retry the loser. The file shown ends partway through this test.

## Relationships
- `@kernel/registry`, `@kernel/events` and `@kernel/outbox` provide module registration, domain-event reset, `outboxEventModel` and `settleOutboxNudges`, which flushes outbox delivery.
- `orders` is reached through `orderService` (`@modules/orders`) and `markPaid` (`orders/friends/payments`). Its factories supply orders and `timelineOf`.
- `inventory/module` is registered alongside the other modules.
- `invoicing/module` is the real subscription under test.
- `services/correct-invoice` (`correctInvoice`) is called directly in the redelivery and race tests.
- `services` (`invoicingService`) provides `findInvoiceForOrder` and `issueInvoice`. `services/personal-data` (`collectPersonalData`) is used for the data export. `services/issue-credit-note` backs the `issueCreditNote` factory.
- `repository` (`invoicingRepository`) is used for assertions on invoices and credit notes.
- `model` provides the counter models and the document types.
- `pii` provides `decryptInvoiceParty`.
- `tests/factories` provides `issueCreditNote` and `waitForInvoice`.

## Notes
- State changes are asynchronous, so tests combine `eventually` polling with `settleOutboxNudges()` before asserting.
- The correction key is the outbox row's own id. The test comment says a randomly generated key would never repeat, which would defeat idempotency.
- Credit notes and invoices store the buyer encrypted, so assertions go through `decryptInvoiceParty` with a document-type tag (`'invoice'` or `'credit-note'`) and the document id.
- The reissued invoice's line title references the original invoice and credit-note numbers. The test comment cites Art. 226(6).
