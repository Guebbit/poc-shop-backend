---
source: src/modules/invoicing/services/retention.ts
source_sha256: 9a220dc3b8cb2b62ba798141dd8644ae25f43e7bf2e168e518f8915e3e05b86d
context_sha256: 033d7f8d7051634b07226a849158be4f5bf4f0dc19bb09f773a84cf0c4e8cf1b
generated_at: 2026-12-14T12:49:13.215150+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/retention.ts

## Purpose
Implements the `reap:invoices` sweep. It blanks the buyer block of invoices and credit notes whose tax retention period has ended. The numbered document stays, with its seller, lines and amounts, because stats read revenue from it and a credit note points at its invoice. Only the buyer's personal data is removed.

## Key elements
- **`BuyerErasureReport`**: interface with `invoices` and `creditNotes` counts of documents that lost their buyer block.
- **`eraseKind(kind, years, now)`** (internal): handles one document kind in this order:
  1. Fetch candidates from the repository, using `buyerRetentionScanBound(years, now)` as the bound.
  2. Filter them with `isBuyerRetentionOver`.
  3. Blank the due ones with `eraseBuyers`, passing their ids and `now`.
  4. Delete each document's cached PDF with `removeDocument(storedDocumentName(kind, id))`.
  
  It returns the count reported by `eraseBuyers`, or `0` if nothing is due.
- **`eraseDueBuyers(now = new Date())`**: the exported entry point. It reads `NODE_INVOICE_BUYER_RETENTION_YEARS` from `invoicingConfig()`. It runs `eraseKind` for `'invoice'` and `'credit-note'` concurrently and returns a `BuyerErasureReport`.

## Relationships
- `src/modules/invoicing/config.ts`: supplies the retention years via `invoicingConfig()`.
- `src/modules/invoicing/domain/index.ts`: provides `buyerRetentionScanBound` and `isBuyerRetentionOver`. `src/modules/invoicing/domain/retention.ts` is a neighbor in the graph, but this file does not import it directly.
- `src/modules/invoicing/repository.ts`: `invoicingRepository` is used for the reads and writes (finding candidate documents and erasing buyers).
- `src/modules/invoicing/pii.ts`: provides the `InvoiceDocumentKind` type.
- `src/modules/invoicing/providers/document-store.ts`: `removeDocument` deletes the cached PDFs.
- `src/modules/invoicing/services/render.ts`: `storedDocumentName` gives the stored PDF name for a document.
- `src/modules/invoicing/jobs.ts` and `src/modules/invoicing/services/index.ts` are graph neighbors, but this file shows no interaction with them. The `reap:invoices` name suggests the job layer calls `eraseDueBuyers`; the file doesn't confirm that.

## Notes
- **Order matters.** Buyers are blanked before PDFs are deleted. A PDF rendered between the two steps would carry no buyer. A PDF left behind by a crash is reaped by `reap:invoice-pdfs` within its own window.
- **Idempotent.** A document with no buyer block is not a candidate, so re-running the sweep is safe.
- **Testing.** `now` is injectable so tests can pass their own time.
- **Detail.** Further detail on retention is in `docs/modules/invoicing.md#retention`.
