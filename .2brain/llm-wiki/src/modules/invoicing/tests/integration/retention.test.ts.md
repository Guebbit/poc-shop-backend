---
source: src/modules/invoicing/tests/integration/retention.test.ts
generated_at: 2026-12-15T06:17:14.953488+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/integration/retention.test.ts

## Purpose
End-to-end integration test for the `reap:invoices` retention job. It checks that an invoice or credit note loses its buyer block (`billingAddress`) once its tax retention period ends, keeps all other data, has its cached PDF deleted, and is unaffected by a second run.

## Key elements
- **`beforeEach` / `afterEach`**: register the users, products, inventory, orders and invoicing modules, create a temp directory, and point `NODE_DOCUMENT_STORE_PATH` at it. Teardown resets domain events and removes the directory.
- **`invoiceIssuedAt(issuedAt, timezone = 'Europe/Rome')`**: creates a user, a product (price 10.00) and an order with a London billing address. It marks the order paid, waits for the invoice, then overwrites the invoice's `issuedAt` and `timezone`. It returns `{ orderId, invoiceId }`.
- **`invoiceBuyer(id)` / `creditNoteBuyer(id)`**: read back the `billingAddress` still stored on an invoice or credit note.
- **Test cases** (all call `eraseDueBuyers(now)` on the invoicing service):
  - Erasure happens at local New Year of issue year + 11, and not a minute earlier. The report is `{ invoices: 1, creditNotes: 0 }` and `buyerErasedAt` is set to the run time.
  - An invoice issued at 31 Dec 23:30 UTC counts into the next year, as Rome time does.
  - Every other field is unchanged, ignoring `billingAddress`, `buyerErasedAt` and `updatedAt`, and the `sumInvoices` stats totals are the same before and after.
  - A credit note is judged on its own `issuedAt`, so an erased invoice and a retained credit note can coexist.
  - The cached PDF of an erased document is deleted and other stored files are left alone.
  - A second run reports `{ invoices: 0, creditNotes: 0 }`.

## Relationships
- **`src/kernel/registry.ts`** (`registerModules`) and **`src/kernel/events.ts`** (`resetDomainEvents`): used to build the module set before each test and to clear events after.
- **Module files** (`products`, `inventory`, `orders`, `invoicing` `module.ts`): registered so that invoices are issued when an order is paid.
- **`src/modules/orders/friends/payments.ts`** (`markPaid`): triggers invoice creation.
- **`src/modules/orders/tests/factories.ts`**: `createOrder` and `toOrderItem` build the order.
- **`src/modules/invoicing/tests/factories.ts`**: `waitForInvoice` and `issueCreditNote` come from the invoicing test factories.
- **`src/modules/invoicing/model.ts`**: `invoiceModel` and `creditNoteModel` are used directly to backdate `issuedAt` and to read documents.
- **`src/modules/invoicing/repository.ts`**: `invoicingRepository.sumInvoices` is used to check that stats totals survive erasure.
- **`src/modules/invoicing/services/index.ts`**: `invoicingService.eraseDueBuyers` is the code under test.
- **`src/modules/invoicing/providers/document-store.ts`**: `writeDocument` seeds cached PDFs in the temp store.

## Notes
- The unit under test is called through the service (`eraseDueBuyers`), not through the `reap:invoices` command. The test treats them as the same thing.
- Time is controlled by passing `now` into `eraseDueBuyers`, and `issuedAt` is backdated by direct model updates.
- The test relies on `waitForInvoice`, so invoice creation is asynchronous and event-driven.
