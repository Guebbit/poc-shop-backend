---
source: src/modules/invoicing/tests/unit/render.test.ts
source_sha256: 47d9634fb981c10c4d16e58415aa907f3627fece7ce1992413c34acf36a27b26
context_sha256: c23d0f48a899c6cae433e31402ced8fa195ba7f65c7a31d90a9a029566a5c1ca
generated_at: 2026-12-14T12:51:13.089501+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/unit/render.test.ts

## Purpose
Unit tests for `renderInvoicePdf` and `renderCreditNotePdf`, covering the stored-copy layer in front of the PDF renderer. The e-invoicing provider is mocked (no Chromium), while the document store is real, writing to a temp directory. The tests check these behaviours: the second download is served from the stored file, a retention of `0` stores nothing, and a failing store never fails the download.

## Key elements
- `renderDocument`: a `jest.fn` standing in for the provider's `render`. It returns `pdf-1`, `pdf-2` and so on, so a stored copy can be told apart from a fresh render.
- `jest.mock('../../providers', ...)`: makes `resolveEInvoicingProvider` return a provider whose `render` delegates to `renderDocument`.
- `jest.mock('../../providers/document-store', ...)`: keeps the real module but wraps `readDocument` and `writeDocument` in `jest.fn` pass-throughs, so single calls can be made to reject.
- `beforeEach` / `afterEach`: create and remove a temp dir `root`. They set `NODE_DOCUMENT_STORE_PATH` to it and `NODE_INVOICE_PDF_RETENTION_DAYS` to `'30'`, and reset `renderDocument`.
- `storedNames()`: returns the sorted file names in the store.
- `anInvoice(id)` / `aCreditNote(id)`: build stub `InvoiceDocument` / `CreditNoteDocument` objects with a shared `SELLER`.
- Test groups:
  - **Stored copy:**
    - The first download renders and the second is served from the stored file.
    - Files are named `invoice-<id>.pdf` and `credit-note-<id>.pdf`, so documents never share a name.
    - A credit note is stored beside the invoice with the same id.
    - The provider receives `reversalOf: { number, reason }` for a credit note.
    - A deleted file is rendered again.
  - **Retention `0`:** nothing is stored and every download renders.
  - **Failing store:** if `writeDocument` or `readDocument` rejects once, the download still returns a freshly rendered PDF.

## Relationships
- `src/modules/invoicing/services/render.ts`: the code under test (`renderInvoicePdf`, `renderCreditNotePdf`).
- `src/modules/invoicing/providers/document-store.ts`: used for real, with `readDocument` and `writeDocument` wrapped as mocks.
- `src/modules/invoicing/model.ts`: supplies the `InvoiceDocument` and `CreditNoteDocument` types for the stubs.
- `tests/support/environment.ts`: `setEnvironment` sets the env vars.
- `tests/support/stub.ts`: `asStub` casts partial objects to the document types.

## Notes
- The store functions are replaced with `jest.mock` wrappers rather than `jest.spyOn`. `spyOn` cannot redefine a namespace import's getter under the mutation run's swc transform; the file points to `tests/support/ports.ts` for details.
- The stubs contain only the fields the renderer reads: `lines`, `seller`, `taxSummary`, `number`, and `invoiceNumber` or `reason` for credit notes.
