---
source: src/modules/invoicing/tests/integration/retention.test.ts
generated_at: 2026-12-19T11:34:31.362269+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/integration/retention.test.ts

## Purpose
End-to-end integration test for the `reap:invoices` retention job. It checks that an invoice or credit note loses only its buyer block (`billingAddress`) once its tax retention period ends, keeps all other data and stats totals, loses its cached PDF, and that a second run changes nothing. It exercises `invoicingService.eraseDueBuyers`.

## Key elements
- **`beforeEach` / `afterEach`**: Registers the users, products, inventory, orders and invoicing modules. Creates a temp directory and points `NODE_DOCUMENT_STORE_PATH` at it. Afterwards, resets domain events and removes the directory.
- **`invoiceIssuedAt(issuedAt, timezone = 'Europe/Rome')`**: Creates a user, a product (price `10.00`) and an order with a GB billing address. Marks the order paid, waits for the invoice, then overwrites its `issuedAt` and `timezone`. Returns `{ orderId, invoiceId }`.
- **`invoiceBuyer` / `creditNoteBuyer`**: Read the remaining `billingAddress` from an invoice or credit note by id.
- **Test cases** (`describe('reap:invoices')`):
  - The buyer is blanked once local New Year of issue year + 11 arrives, and not a minute before. The test also checks that `buyerErasedAt` is set to the run time.
  - An invoice issued 31 Dec 23:30 UTC counts as the next year in Rome.
  - All other fields and the `sumInvoices` totals are unchanged.
  - A credit note is judged on its own issue date.
  - The cached PDF of an erased document is deleted and other files are left alone.
  - A second run returns zero counts.

## Relationships
- **`src/modules/invoicing/services/index.ts`**: exports `invoicingService`. Its `eraseDueBuyers(now)` is the code under test and returns a report shaped like `{ invoices, creditNotes }`.
- **`src/modules/invoicing/model.ts`**: `invoiceModel` and `creditNoteModel` are used to backdate `issuedAt` and to inspect stored documents.
- **`src/modules/invoicing/repository.ts`**: `invoicingRepository.sumInvoices` is compared before and after erasure.
- **`src/modules/invoicing/providers/document-store.ts`**: `writeDocument` seeds fake PDFs in the temp store.
- **`src/modules/invoicing/tests/factories.ts`**: provides `waitForInvoice` and `issueCreditNote`. Credit-note issuing is implemented in `src/modules/invoicing/services/issue-credit-note.ts`.
- **Orders**: `markPaid` from `src/modules/orders/friends/payments.ts` and the factories in `src/modules/orders/tests/factories.ts` (`createOrder`, `toOrderItem`) trigger invoice creation.
- **`src/kernel/registry.ts` and `src/kernel/events.ts`**: `registerModules` wires the modules together, and `resetDomainEvents` cleans up between tests.
- **Module definitions** (`src/modules/products/module.ts`, `src/modules/inventory/module.ts`, `src/modules/orders/module.ts`, `src/modules/invoicing/module.ts`, plus the users module): all are registered so the paid-order-to-invoice flow works.

## Notes
- The retention cutoff is the local New Year of (issue year + 11) in the document's stored `timezone`. The tests use `Europe/Rome` and check it at the 22:59Z and 23:30Z boundary on 31 Dec.
- The "keeps every other field" test ignores `billingAddress`, `buyerErasedAt` and `updatedAt` when comparing documents.
- The credit-note test expects the credit note, issued in 2020, to keep its buyer, while the 2015 invoice is erased.
- `setupTestDb()` is called at module level and handles database setup.
