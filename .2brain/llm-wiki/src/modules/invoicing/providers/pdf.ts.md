---
source: src/modules/invoicing/providers/pdf.ts
source_sha256: ef0ae15a7df15049b4ec11f61f4f68a8d3a2f2aed405c58e7324437db7fa94d0
context_sha256: d0dc26015e99940c00d2370dd05f4654812e0049bc1310df3c8815c9f5631623
generated_at: 2026-12-14T12:47:24.919190+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/providers/pdf.ts

## Purpose
The default (and only shipped) e-invoicing provider. It renders an invoice or credit note to a PDF using an EJS template and headless Chromium, through the same pipeline `orders` uses for its receipt (`renderHtmlToPdf` from `@modules/browser`). It implements the `EInvoicingProvider` port defined in the providers index.

## Key elements
- **`pdfEInvoicingProvider`** (export): an `EInvoicingProvider` named `'pdf'`. Its `render(document)` does the following:
  1. Reads the logo.
  2. Renders the EJS template with `buildDocumentView(document.locale, document)` plus `logoDataUri`.
  3. Passes the HTML and print options to `renderHtmlToPdf`, with a footer from `buildDocumentFooter`.
  4. Returns the result as a `Buffer`.
- **`DOCUMENT_TEMPLATE`**: path to `../templates/documents/invoicing.document.ejs`. All documents print through it, and this module owns it.
- **`readLogo()`**: reads `logo.svg` (next to the template) once and memoises it as a `data:image/svg+xml;base64,...` URI. If the read fails, the cached promise is cleared so the next render retries.
- **`printOptions(footer)`**: builds the `page.pdf()` options:
  - A4 format with `printBackground` on.
  - Margins of 16mm, with 20mm at the bottom.
  - An empty header.
  - An inline-styled footer, with the footer text escaped through `ejs.escapeXML`.

## Relationships
- **`src/modules/browser/index.ts`**: this is where `renderHtmlToPdf` is imported from. `src/modules/browser/services/pdf.ts` is a neighbor, but this file doesn't import it directly.
- **`src/modules/invoicing/emails.ts`**: supplies `buildDocumentView` (the template context) and `buildDocumentFooter` (the footer text).
- **`src/modules/invoicing/providers/index.ts`**: defines the `EInvoicingProvider` type that this file implements.
- **`src/modules/invoicing/tests/unit/pdf-provider.test.ts`**: the unit test for this provider.

## Notes
- The render locale is always the document's own frozen locale (`document.locale`), never the viewer's request locale. A document records what was issued, in the language it was issued in.
- The renderer refuses every request that is not a `data:` one (`refuseNonDataRequest`). That is why the logo is inlined as a data URI.
- The template sits one level deeper (`templates/documents/`) than the module's other templates. Nothing resolves it by name, and this keeps it out of `mailer.ts#registerTemplateDirectories`' non-recursive collection.
- `ejs.renderFile` is called with `root: process.cwd()` so root-relative `include("/...")` paths resolve.
- `printBackground` is needed because the tinted banner, chips and totals card are backgrounds, which Chromium drops from print by default.
- Chromium prints its own date and title in the header unless it gets an empty one, hence `headerTemplate: '<span></span>'`. The footer has to set its own font size and page margin inline.
- See `docs/modules/invoicing.md#the-pdf` for more.
