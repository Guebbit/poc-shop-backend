---
source: src/modules/invoicing/tests/integration/correct-invoice.test.ts
source_sha256: 4a6c73482b3d7ac8b7fe970b15a48b8e4c6942fd808bbd3abb8c8539906852c5
context_sha256: 2eb9e831c886fc11527e5011df9c2f46904ce96877a9324563562a92861d8763
generated_at: 2026-12-19T11:34:06.449197+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/integration/correct-invoice.test.ts

## Purpose
End-to-end integration test for staff correcting the buyer on an invoiced order. `orders` writes the new billing address and announces it, then `invoicing` cancels the live invoice with a credit note and issues a replacement. Tests go through `orderService.correctBillingAddress` and the real `module.ts` event subscription, so the event wiring is covered too. The one exception is the redelivery test, which calls the listener's function twice with one event id. Documented in `docs/modules/invoicing.md#correcting-the-buyer`.

## Key elements
- **Setup**: `setupTestDb()`, `seedStartingRates`, and `registerModules([users, products, inventory, orders, invoicing])` before each test. `resetDomainEvents()` runs after each test.
- **`BEFORE` / `AFTER`**: the checkout address (Mario Rossi) and the corrected one (Rossi Srl with VAT number `IT01234567890`).
- **`paidAndInvoiced()`**: creates a user, a 25.00 product and an order billed to `BEFORE`, calls `markPaid`, then `waitForInvoice`. Returns `{ orderId, userId, invoice }`.
- **`correct(orderId, address?)`**: calls `orderService.correctBillingAddress` as an `admin` caller. The address defaults to `AFTER`.
- **`waitForNotes(orderId, count)`**: polls with `eventually` until the order has at least `count` credit notes, then returns them.
- **`buyerOf(invoice)`**: decrypts the invoice's buyer block with `decryptInvoiceParty`.
- **`counters()`**: reads the invoice and credit-note number counters' `seq`.
- **Scenarios** in `describe('correcting the buyer of an invoiced order')`:
  - The buyer's data export (`collectPersonalData`) includes the cancelled invoice, the credit note and the reissued invoice.
  - A refund-less credit note with reason `correction` cancels the old invoice, which becomes `corrected`. The new invoice is `issued` to the new buyer. The credit note keeps the OLD buyer. The order timeline gets `billing_corrected` and `invoice_corrected` entries.
  - After a partial refund, only the remainder is credited and reissued (20.00). The reissued line title references the original invoice number and the refund credit note number (the test cites Art. 226(6)).
  - A later refund is credited against the live (reissued) invoice, with reason `refund`.
  - With no invoice yet, nothing is issued, and the future invoice carries the corrected buyer.
  - Two successive corrections give two `correction` notes, invoice statuses `corrected, corrected, issued`, and the last buyer live.
  - A repeated paid event (`invoicingService.issueInvoice`) returns the live invoice and adds none.
  - Redelivering the same correction event (`correctInvoice(orderId, correctionKey)`) returns the existing note and issues nothing. It also burns no numbers, because the `correctionKey` equals the `order.billing_corrected` outbox row's `_id`.
  - Two concurrent `correctInvoice` calls on one invoice: one is rejected (the test comment says the outbox would retry it), and the other goes through.
  - The file continues past the point shown here.

## Relationships
- `@kernel/registry` (`registerModules`), `@kernel/events` (`resetDomainEvents`) and `@kernel/outbox` (`outboxEventModel`, `settleOutboxNudges`) provide the wiring. The outbox is how the events reach `invoicing`.
- `@modules/orders` (`orderService`) and `orders/friends/payments` (`markPaid`) drive the order side. `inventory/module` is registered as part of the module set.
- `invoicing/module` is the real subscription under test.
- `services/correct-invoice` (`correctInvoice`) is called directly in the redelivery and race tests.
- `services` (`invoicingService`), `services/personal-data` (`collectPersonalData`), `pii` (`decryptInvoiceParty`), `repository` (`invoicingRepository`) and `model` (counter models, document types) are used for assertions.
- `tests/factories` supplies `issueCreditNote` and `waitForInvoice`. `services/issue-credit-note` is not imported here, so the factory presumably wraps it, but that isn't visible in this file.

## Notes
- Assertions on async results are preceded by `settleOutboxNudges()` or `eventually`/`waitForNotes`. Without them the tests would race the outbox.
- The redelivery test relies on the idempotency key being the outbox row's own id, because a random key would never repeat.
