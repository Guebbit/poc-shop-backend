---
source: src/modules/invoicing/tests/unit/pdf-provider.test.ts
source_sha256: da939f497e5ad7eda4a812ecf50d88fac1d04f12c7895199ac535067dea8c714
context_sha256: 879f3b3e20fcff4e1f9eeaec3df470a4db3eefecd94efe7cadbd71091de1bd0e
generated_at: 2026-12-14T12:50:59.758760+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/unit/pdf-provider.test.ts

## Purpose
Unit tests for the shipped PDF e-invoicing provider's real EJS template. The headless browser is mocked, so the HTML handed to it can be captured and inspected. This checks that the template actually prints the strings and fields the view-model produces (a separate `emails.test.ts` only proves those strings exist).

## Key elements
- `printed`: a `jest.fn` standing in for the browser. A `jest.mock('@modules/browser')` makes `renderHtmlToPdf` forward `(html, options)` to it. `beforeEach` resets it to resolve with an empty `Uint8Array`.
- `DOCUMENT`: a fixture `EInvoicingDocument`. It is an Italian invoice for a single line (Widget, 22% VAT, €12.20 total) billed to a business with a VAT number.
- `htmlOf(document)`: calls `pdfEInvoicingProvider.render` and returns the HTML from the first `printed` call.
- Tests in `describe('the invoice template')`:
  - **Buyer VAT line:** it is printed for a business buyer and omitted for a private one.
  - **Credit notes:** a `correction` credit note says "cancels invoice N" and still prints the old buyer. A `refund` credit note says "reverses invoice N". The reversal banner (`class="notice"`) appears only on credit notes.
  - **Legal fields:** every legal field of an invoice is present, including the order number, formatted date and amounts, column and total labels, a tax chip and "VAT number not configured".
  - **Shipping:** the breakdown appears only when `shippingByRate` is non-empty.
  - **Logo:** it is embedded as a base64 `data:` SVG URI, and no `src` or `href` attribute starting with `https:` appears.
  - **Erased buyer:** with no billing address and `buyerErasedAt` set, the page says personal data was removed and omits the buyer name.
  - **Render options:** `format: 'A4'` and `printBackground: true` are passed.
  - **Footer:** the footer template repeats the seller, VAT number and document number, and HTML-escapes the seller name (`Smith &amp; &lt;Sons&gt;`).
  - **Logo read retry:** a failed logo read is not cached, and a later render retries it.

## Relationships
- `../../providers/pdf`: provides `pdfEInvoicingProvider`, the unit under test. Its `render(document)` is called directly. The retry test re-imports this module to get a fresh copy.
- `../../providers` (index): supplies the `EInvoicingDocument` type used for the fixture and for the test inputs.
- `@modules/browser`: mocked. `renderHtmlToPdf` is the boundary where HTML and print options are captured.

## Notes
- The logo-retry test needs a fresh provider copy because the logo is memoised. It loads the module in isolation, mocks `node:fs/promises` so only `readFile` is swapped (the first call rejects with "disk gone", then it resolves with base64), and then asserts `readFile` ran twice. It calls `jest.dontMock('node:fs/promises')` at the end.
- Tests that render twice call `printed.mockClear()` between renders, because `htmlOf` always reads `mock.calls[0]`.
- Assertions match literal English strings and markup, so changes to template wording or classes will break them.
