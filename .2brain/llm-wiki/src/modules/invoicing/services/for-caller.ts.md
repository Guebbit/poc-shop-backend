---
source: src/modules/invoicing/services/for-caller.ts
source_sha256: a3a3c72b8844f607985fc4c3ac3c14ece73eaff8798adc9ae24f7a2053a87870
context_sha256: 228db31b6b7a81f19d8a3d2268036c9ff960ab23266b976cdb88a80225c40ae7
generated_at: 2026-12-15T06:16:23.173665+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/for-caller.ts

## Purpose
Provides the three reads behind the invoice and credit-note routes. Each one answers a caller rather than an id. The order is first read through the caller's own scope, so a stranger gets the order's own 404. The credit-note visibility rule sits here with the lookups it guards. The controller keeps the request-only work: the staff-read audit and the PDF bytes.

## Key elements
- `ReadFor<TDocument>`: a `{ document, order }` pair. The order is returned so the staff-read audit can name its buyer.
- `invoiceForCaller(orderId, authContext)`: returns the order's invoice and its order. It returns a 404 if the order is unknown or unreadable. It returns a 404 with `ORDER_INVOICE_NOT_ISSUED` if no invoice exists yet.
- `creditNotesForCaller(orderId, authContext, context)`: returns the order's credit notes. If the caller may read the order but not the money, it returns an empty success list instead of a refusal. It returns a 404 if the order is not readable.
- `creditNoteForCaller(orderId, creditNoteId, authContext, context)`: returns one credit note and its order. It returns `ORDER_CREDIT_NOTE_NOT_ISSUED` (404) if the id is malformed, the credit note is unknown, or the caller may not see credit notes.
- `mayReadCreditNotes` (internal): allows the buyer (`isBuyer`) or any caller holding `display:Payment`. Otherwise it calls `auditForbidden` and returns `false`. It also returns `false` when there is no `authContext`.
- `creditNoteNotIssued` (internal): builds the 404 reject with the localized "credit-note-not-issued" message.

## Relationships
- **Orders** (`@modules/orders`, via `src/modules/orders/index.ts`): the scoped order read that gates every function comes from the orders module's `orderService`. `isBuyer` and the `OrderDocument` type come from the same module.
- **Invoice and credit-note lookups**: `findInvoiceForOrder` (`issue-invoice.ts`) and `findCreditNotesForOrder` / `findCreditNoteForOrderById` (`issue-credit-note.ts`) fetch the documents once access is cleared. `../model` supplies the `InvoiceDocument` and `CreditNoteDocument` types.
- **Permissions**: `holds` (`@kernel/ability`) and `callerForSubject` (`@kernel/permissions`) check `display:Payment`.
- **Observability**: `auditForbidden` (`forbidden.ts`) records refused credit-note reads.
- **HTTP and i18n**: `generateSuccess` / `generateReject` (`response.ts`) build the responses. `t` (`@infrastructure/i18n`) supplies the localized messages. `ERROR_CODES` supplies the error codes.
- **Persistence**: `isObjectIdString` (`create-repository`) validates the credit note id.

## Notes
- Reading the order is not enough to see credit notes. They carry the refund amount and billing address, so the warehouse, which can read orders, is refused. This matches how the refund list is refused for the same reason.
- A refusal to list credit notes is deliberately silent: the caller gets an empty list and is not told any exist. A refusal on a single credit note looks the same as "not issued".
- The refusal is audited here, not by a route guard, because the route serves buyers and staff alike.
- `creditNoteId` is left unchecked on purpose, so a malformed id gets the same "not issued" answer. The 404 still depends on the caller being able to see the order at all.
