---
source: src/modules/invoicing/services/render.ts
source_sha256: 87a103a03b541378d3dc78e7b124d64c90a5ac9bf86119dc6aafefe5f2df9d19
context_sha256: cbe17bfde764001502e0e2d2510d6fbca1e3b2b7d81c54d6bbef15d2d18712e1
generated_at: 2026-12-14T12:49:00.586927+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/render.ts

## Purpose
Turns a frozen invoice or credit note into PDF bytes. It is the only place either document reaches `resolveEInvoicingProvider`, so controllers never touch the provider port. PDFs are rendered lazily on the first download, not at issue. They are then kept on disk for `NODE_INVOICE_PDF_RETENTION_DAYS` and served from there. The frozen Mongo data is the record, and the stored file is a regenerable copy.

## Key elements
- `renderInvoicePdf(invoice)`: returns the invoice's PDF bytes from the stored copy, or renders (kind `'invoice'`) and stores it.
- `renderCreditNotePdf(creditNote)`: does the same for a credit note (kind `'creditNote'`). It adds `reversalOf: { number: creditNote.invoiceNumber, reason: creditNote.reason }`.
- `storedDocumentName(kind, id)`: exported. Builds the stored file name `${kind}-${String(id)}.pdf`, for example `invoice-<id>.pdf` or `credit-note-<id>.pdf`.
- `sharedFields(document, kind)`: internal. Maps the fields both documents share into an `EInvoicingDocument` (without `kind` and `reversalOf`). It decrypts `billingAddress` via `decryptInvoiceParty(address, kind, document._id)` when one is present.
- `storedOrRendered(name, render)`: internal. Implements the read-through cache described below.
- `readStored` / `storeBestEffort`: internal wrappers around `readDocument` / `writeDocument` that swallow errors and log a warning.

## Relationships
- `src/modules/invoicing/providers/index.ts`: supplies `resolveEInvoicingProvider()` and the `EInvoicingDocument` type. `.render(...)` produces the bytes.
- `src/modules/invoicing/providers/document-store.ts`: supplies `readDocument` and `writeDocument` for the on-disk copies.
- `src/modules/invoicing/config.ts`: `invoicingConfig().NODE_INVOICE_PDF_RETENTION_DAYS` controls whether stored copies are used.
- `src/modules/invoicing/pii.ts`: supplies `decryptInvoiceParty` and the `InvoiceDocumentKind` type. The kind is used as AAD for address decryption.
- `src/modules/invoicing/model.ts`: supplies the `InvoiceDocument` and `CreditNoteDocument` types.
- `src/infrastructure/adapters/logger.ts`: used to log store read/write failures as warnings.
- `src/modules/invoicing/services/index.ts` and `src/modules/invoicing/services/retention.ts` are graph neighbors. This file doesn't import them, so any interaction with them isn't visible here.
- `src/modules/invoicing/tests/unit/render.test.ts`: the unit tests for this file.

## Notes
- Flow: if retention is `0`, always render and never read or write the store. Otherwise it reads the stored copy and falls back to render-then-store.
- A read error or a write error never fails a download. A read error falls back to rendering, and a write error still returns the bytes. Both are logged with `logger.warn`.
- Two simultaneous first downloads both render. The code treats this as harmless because the bytes are identical and the store's write is atomic.
- The decrypted address exists only inside the render path. This is the only place the stored address is decrypted.
- Output is deterministic for a given frozen row, barring a provider upgrade.
- The `// Stryker disable next-line all` comments exclude the logging calls from mutation testing.
