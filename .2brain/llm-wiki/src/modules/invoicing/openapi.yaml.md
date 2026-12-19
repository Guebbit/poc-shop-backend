---
source: src/modules/invoicing/openapi.yaml
source_sha256: 39a047f8f1d9bc96ac89bd1896c3cb2db5a3d50ebb4785b85234e5008139e810
context_sha256: f9fead652766e529a2971cd17e965eb02aa99e0b98fd955f3fa72d40b3958eab
generated_at: 2026-12-19T11:33:34.573883+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0) for the invoicing module. It describes the HTTP endpoints for downloading an order's frozen invoice and credit-note PDFs and for listing credit notes. It also declares the module's error codes and its section of the account data export.

## Key elements
- **Tag `Invoicing`** (`x-family: Buying`): groups the frozen invoice and credit-note PDFs, which are issued at payment and at refund.
- **`GET /orders/{id}/invoice`** (`getOrderInvoice`):
  - Returns the invoice as `application/pdf`. `Content-Disposition` is `inline; filename="invoice-<number>.pdf"`.
  - It is marked `x-cache: no-store`.
  - It returns `404` if no invoice has been issued, and `429` and `503` for rate limiting and a full render queue.
  - After a correction of the buyer's details, this is the live invoice that replaced the cancelled one.
- **`GET /orders/{id}/credit-notes`** (`listOrderCreditNotes`):
  - Returns `CreditNotesResponse` JSON, oldest first.
  - It has one entry per settled refund, plus one per buyer-details correction.
  - The list is unpaged.
  - It is empty if the order was never refunded, has no invoice, or the caller may not read its money. Buyers see their own. Staff need `display:Payment`.
- **`GET /orders/{id}/credit-notes/{creditNoteId}`** (`getOrderCreditNote`):
  - Returns the credit-note PDF as `inline; filename="credit-note-<number>.pdf"`.
  - It is marked `x-cache: no-store`.
  - It returns `404`, `429` and `503`.
- **`x-error-codes`**:
  - `ORDER_INVOICE_NOT_ISSUED` (404)
  - `ORDER_CREDIT_NOTE_NOT_ISSUED` (404)
  - Each is attached to its operation's `404`.
- **`x-personal-data.invoicing`**: this module's section of the `POST /account/export` response. It is an object with required `invoices` and `creditNotes` arrays of `ExportInvoiceDocument`.
- **Schemas**:
  - `CreditNoteSummary`: `id`, `number`, `issuedAt`, `currency`, `grandTotal`, `reason` (`refund` or `correction`), and an optional `refundId` that is absent on a correction.
  - `CreditNotesResponse`: `{ items: CreditNoteSummary[] }`.
  - `ExportInvoiceDocument`: `orderId`, `number`, `issuedAt`, `currency`, `grandTotal`.

## Relationships
- Shared parameters, responses and schemas (`IdPathParam`, `Unauthorized`, `NotFound`, `TooManyRequests`, `ServiceUnavailable`, `Id`, `CurrencyCode`, `NonNegativeDecimalAmount`) are `$ref`'d from a shared root contract file outside this file's listed neighbors.
- The `x-personal-data` comment says a bundler adds the `invoicing` section to `AccountExportResponse`. Removing the module removes the section.
- The file's comments and descriptions refer to the orders module's endpoints and its not-found error (`GET /orders/{id}`, `PUT /orders/{id}/billing-address`). The content does not reference `src/modules/orders/asyncapi.domain-events.yaml` directly. The description says the invoice is issued when the order moves `pending → paid`.
- `src/modules/invoicing/module.yaml` and `src/modules/invoicing/templates/documents/logo.svg` are not referenced in this file.
- A comment says a rate limiter (`invoicingLimiter`) sits in front of the invoice route, defined in the module's routes file.

## Notes
- Unknown or inaccessible orders return `404` with the orders module's not-found code, not the invoicing codes. Callers deliberately cannot tell the two apart.
- A credit note that doesn't exist, belongs to another order, or sits on an order the caller can't read all return the same `404`.
- An order whose invoice listener failed is "not invoiced yet" and takes no number from the gap-free series.
- A `503` means every render slot is busy and the queue is full. `Retry-After` says when to retry. A stored copy never meets this.
- `CreditNoteSummary` is deliberately thin. Lines, seller identity and VAT stay in the PDF. The export schema follows the same rule.
- `additionalProperties: false` is set on all schemas.
