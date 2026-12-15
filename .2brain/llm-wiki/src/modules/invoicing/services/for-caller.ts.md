---
source: src/modules/invoicing/services/for-caller.ts
generated_at: 2026-12-14T12:48:19.047077+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/for-caller.ts

## Purpose
Provides the three reads behind the invoice and credit-note routes, each answering a *caller* rather than a bare id. The order is first read through the caller's own scope, so a stranger gets the order's own 404. The rule for who may see credit notes lives here, next to the lookup it guards. The controller keeps only request-bound work: the staff-read audit and the PDF bytes.

## Key elements
- `ReadFor<TDocument>`: pairs a document with its `OrderDocument`. The staff-read audit needs the order to name its buyer.
- `invoiceForCaller(orderId, authContext)`: returns the order's invoice plus its order. It returns a 404 if the order is unknown or unreadable. It returns a 404 with `ORDER_INVOICE_NOT_ISSUED` if no invoice exists yet.
- `creditNotesForCaller(orderId, authContext, context)`: returns the order's credit notes. If the caller may not see them, it returns a success with an empty list. It does not signal that any exist. An unreadable order gives a 404.
- `creditNoteForCaller(orderId, creditNoteId, authContext, context)`: returns one credit note plus its order. A malformed or unknown id, or a caller who may not see credit notes, gets the "not issued" 404 (`ORDER_CREDIT_NOTE_NOT_ISSUED`).
- `mayReadCreditNotes` (private): allows the buyer (`isBuyer`) or anyone holding `display:Payment`. Otherwise it records an `auditForbidden` entry and returns false. It also returns false when there is no `authContext`.
- `creditNoteNotIssued` (private): builds the shared 404 reject.

## Relationships
- **Orders** (`@modules/orders`): the scoped order read (`orderService.getForCaller`) gates every function. `isBuyer` and `OrderDocument` also come from this module.
- **Sibling services**: `findInvoiceForOrder` (`issue-invoice`) and `findCreditNotesForOrder` / `findCreditNoteForOrderById` (`issue-credit-note`) do the actual lookups once access is established.
- **Kernel** (`@kernel/ability`, `@kernel/permissions`): `holds` and `callerForSubject` check the `display:Payment` permission.
- **Observability**: `auditForbidden` logs refused credit-note access.
- **HTTP response / i18n**: `generateSuccess` and `generateReject` build the results. `t` supplies the messages.
- **Persistence**: `isObjectIdString` validates the credit-note id.
- **Model**: `CreditNoteDocument` and `InvoiceDocument` types come from `../model`.

## Notes
- Having access to the order is not enough for credit notes. They carry the refund amount and billing address, so staff such as the warehouse, who can read orders but not `display:Payment`, are refused.
- The refusal is audited here because no route guard sees it. The route serves buyers and staff alike.
- `creditNoteId` is deliberately unchecked on entry. A malformed id must give the same "not issued" answer as an unknown one.
- The list endpoint returns an empty list and the single-item endpoint returns a 404 when access is refused. Neither says whether credit notes exist.
