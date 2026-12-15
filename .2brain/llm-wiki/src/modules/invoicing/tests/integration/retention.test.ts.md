---
source: src/modules/invoicing/tests/integration/retention.test.ts
generated_at: 2026-12-14T12:50:27.763101+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/integration/retention.test.ts

## Purpose
End-to-end integration test for the `reap:invoices` retention job. It checks that invoices and credit notes lose their buyer block (`billingAddress`) at the end of their tax retention period. Everything else on the document stays, the cached PDF is deleted, and a second run is a no-op. The test drives this through `eraseDueBuyers(now)` on the invoicing service.

## Key elements
- **`beforeEach` / `afterEach`**: `beforeEach` registers the users, products, inventory, orders and invoicing modules. It creates a temp directory and points `NODE_DOCUMENT_STORE_PATH` at it. `afterEach` resets domain events and removes the directory.
- **`invoiceIssuedAt(issuedAt, timezone = 'Europe/Rome')`**: builds a user, a product (price 10.00) and an order with a GB billing address, then marks the order paid. It waits for the invoice to be generated, then overwrites the invoice's `issuedAt` and `timezone`. It returns `{ orderId, invoiceId }`.
- **`invoiceBuyer(id)` / `creditNoteBuyer(id)`**: read the stored `billingAddress` of an invoice or credit note.
- **Test cases** (in `describe('reap:invoices')`):
  - Buyer erased once local New Year of issue year + 11 arrives, and not before. The test uses the cutoffs 22:59Z and 23:30Z on 31 Dec 2025 for a 2015 invoice. It expects the report `{ invoices: 1, creditNotes: 0 }` and `buyerErasedAt` set to the run time.
  - A 31 Dec 23:30 UTC issue time counts toward the next year in Rome, so the buyer is still present on 2026-06-01.
  - Non-buyer fields and `sumInvoices` stats totals are unchanged. The comparison ignores `updatedAt`.
  - A credit note is evaluated on its own `issuedAt`. A 2020 credit note on a 2015 invoice leaves the credit note intact and erases the invoice.
  - Only the erased document's cached PDF (`invoice-<id>.pdf`) is deleted. Other files remain.
  - A second run reports `{ invoices: 0, creditNotes: 0 }`.

## Relationships
- `src/kernel/registry.ts` (`registerModules`) and `src/kernel/events.ts` (`resetDomainEvents`) set up and tear down the module graph per test.
- `src/modules/products/module.ts`, `src/modules/inventory/module.ts`, `src/modules/orders/module.ts` and `src/modules/invoicing/module.ts` are registered together (with the users module). Invoice creation is triggered by the paid order, via the orders and invoicing modules.
- `src/modules/orders/friends/payments.ts` (`markPaid`) moves the order to paid, which produces the invoice.
- `src/modules/orders/tests/factories.ts` supplies `createOrder` and `toOrderItem`.
- `src/modules/invoicing/tests/factories.ts` supplies `waitForInvoice` and `issueCreditNote`.
- `src/modules/invoicing/model.ts` (`invoiceModel`, `creditNoteModel`) is used for direct DB updates and reads.
- `src/modules/invoicing/repository.ts` (`invoicingRepository.sumInvoices`) is used to confirm the stats totals are unchanged.
- `src/modules/invoicing/services/index.ts` (`invoicingService.eraseDueBuyers`) is the code under test.
- `src/modules/invoicing/providers/document-store.ts` (`writeDocument`) seeds cached PDFs in the temp store.

## Notes
- The retention boundary is local New Year in the document's own stored `timezone` (Rome by default), not UTC.
- Test dates are hard-coded, so `eraseDueBuyers` takes the "now" instant as an argument and does not read the clock.
- The credit-note test confirms that credit notes are evaluated independently of their parent invoice.
