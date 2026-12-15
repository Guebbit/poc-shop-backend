---
source: src/modules/invoicing/openapi.yaml
source_sha256: 39a047f8f1d9bc96ac89bd1896c3cb2db5a3d50ebb4785b85234e5008139e810
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T12:46:56.433225+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/openapi.yaml

## Purpose
This is the OpenAPI 3.1 contract fragment for the `invoicing` module (version `0.1.0`). It defines the endpoints for downloading frozen invoice and credit-note PDFs and for listing an order's credit notes. It also defines the module's section of the account data export. Shared parameters, responses and schemas are referenced from a shared root contract file (`openapi.root.yaml` under `shared/contracts`).

## Key elements
- **Tag `Invoicing`** (`x-family: Buying`): groups the frozen invoice and credit-note PDFs, "issued at payment and at refund, never before".
- **`GET /orders/{id}/invoice`** (`getOrderInvoice`): returns the order's frozen invoice as `application/pdf`.
  - `Content-Disposition` is `invoice-<number>.pdf`.
  - It answers `404` with `ORDER_INVOICE_NOT_ISSUED` if no invoice has been issued yet.
  - It is `x-cache: no-store`.
  - It can also return `401`, `429` and `503`. The `503` means the render queue is full and comes with `Retry-After`.
- **`GET /orders/{id}/credit-notes`** (`listOrderCreditNotes`): returns `CreditNotesResponse` (`{items: CreditNoteSummary[]}`), oldest first and unpaged. It returns an empty list when there is nothing to show or the caller may not read the order's money.
- **`GET /orders/{id}/credit-notes/{creditNoteId}`** (`getOrderCreditNote`): returns one credit note as a PDF.
  - It answers `404` with `ORDER_CREDIT_NOTE_NOT_ISSUED`.
  - It is `x-cache: no-store`.
  - It can also return `401`, `429` and `503`.
- **`x-error-codes`**: declares `ORDER_CREDIT_NOTE_NOT_ISSUED` and `ORDER_INVOICE_NOT_ISSUED`, both with status 404. Operations map status codes to these codes with their own `x-error-codes`.
- **`x-personal-data.invoicing`**: this module's section of the `POST /account/export` response. It has required `invoices` and `creditNotes` arrays of `ExportInvoiceDocument`.
- **Schemas**:
  - `CreditNoteSummary`: `id`, `number`, `issuedAt`, `currency`, `grandTotal`, `reason` (`refund` or `correction`), and an optional `refundId`.
  - `CreditNotesResponse`: the list wrapper.
  - `ExportInvoiceDocument`: `orderId`, `number`, `issuedAt`, `currency`, `grandTotal`.

## Relationships
No dependency-graph neighbors are listed. The file uses `$ref` pointers to a shared root contract for the `IdPathParam` parameter, the standard error responses (`Unauthorized`, `NotFound`, `TooManyRequests`, `ServiceUnavailable`) and the `Id`, `CurrencyCode` and `NonNegativeDecimalAmount` schemas. Its comments mention a rate limiter in front of the invoice route and the order endpoints (`GET /orders/{id}`, `PUT /orders/{id}/billing-address`), but these are only textual references. The account-export bundler adds the `x-personal-data` section to `AccountExportResponse`.

## Notes
- All three operations use `bearerAuth`.
- Credit-note access is permission-gated. Staff need `display:Payment`, and the buyer sees their own. A missing, foreign or unreadable credit note gets the same `404` on purpose.
- An unknown or inaccessible order returns the same status as a missing invoice, so clients cannot tell the two cases apart.
- Credit notes have `reason: correction` when staff correct the buyer's details. The old invoice is cancelled and reissued, and no money moves. After that, `/invoice` returns the reissued (live) invoice.
- A paid order whose invoice listener failed counts as not yet invoiced. It takes no number from the gap-free series.
- Invoice numbers and credit-note numbers are in separate yearly series.
- The export lists only summary rows, never the full document (lines, seller identity, VAT). It collects them by `orderId`, because neither collection is keyed by `userId`.
- The export arrays are empty rather than absent for accounts with no paid orders.
- Removing the module removes its export section.
