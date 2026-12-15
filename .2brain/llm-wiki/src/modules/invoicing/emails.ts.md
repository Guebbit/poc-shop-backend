---
source: src/modules/invoicing/emails.ts
source_sha256: 523c9ce5e84698b66aa72eeaca212a6c8209b2a897e686e6dcd7f3e91b1b4752
context_sha256: 934cf4773b8e0c25a4c3e00062bccd2a8bb48bcbd6999baa5bcafdbe0edf5d3d
generated_at: 2026-12-14T12:46:10.852838+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/emails.ts

## Purpose
Resolves all the copy for the invoicing module's documents (invoice and credit-note PDFs) into finished strings. The language is passed in as an argument and the output is ready text, so the EJS template behind it only interpolates. It is named `emails.ts` to follow `@modules/orders/emails`, although nothing here is mailed. The PDF is downloaded.

## Key elements
- `TaxCategoryCode` is the type `'S' | 'Z' | 'E'`. These are the EN 16931 VAT categories for standard, zero-rated and exempt.
- `taxCategoryCode(taxRate, rateType)` returns `'S'` for any non-zero rate. For a 0% rate it returns `'E'` if `rateType === 'exempt'`, and `'Z'` otherwise.
- `DocumentVatRow` is one per-line row of the VAT table, with pre-formatted strings and a `categoryCode`.
- `DocumentTaxSummaryRow` is one row of a rate-grouped table: the shipping breakdown or the per-rate summary.
- `DocumentVatBlock` is the whole VAT section. It holds column headers, line rows, an optional shipping table, summary rows, net, tax and grand totals with labels, and the `supplier` identity (legal name, VAT number line, address).
- `buildMeta` (internal) builds the number, issue date and order number with their captions. The date is formatted with `Intl.DateTimeFormat` in the document's timezone.
- `buildBilling` (internal) builds the frozen billing address block, or `undefined` if there is no billing address. It adds a buyer VAT number line when one exists.
- `buildVatBlock` (internal) builds the `DocumentVatBlock`. Details are under Notes.
- `buildDocumentFooter(locale, document)` is exported. It returns the per-page footer: seller legal name, VAT number (or a "missing" text), and the document title plus number, joined with ` · `. It uses the credit-note title when `document.kind === 'creditNote'`.
- The file continues past what was visible. It presumably includes a render-context builder for invoice and credit-note PDFs, but this page does not describe it.

## Relationships
- `src/infrastructure/i18n/index.ts` provides `translator`, which supplies the `t` function used in `buildDocumentFooter`. `TFunction` is the type of the `t` argument passed to the internal builders.
- `src/domain-primitives/money.ts` provides `minorUnitExponent`, `subtractMoney`, `toDecimalString` and `toMinorUnits`. They are used for currency precision and for computing goods VAT per rate.
- `src/modules/orders/index.ts` provides `lineTaxFromRateTotals`, which spreads each rate's frozen goods VAT over that rate's lines. The comments refer to `orderTaxBreakdown` in `src/modules/orders/domain/tax.ts`, which reconciled the figures at issue time.
- `src/modules/shop/index.ts` provides `addressLine`, which formats the seller's address.
- `src/modules/invoicing/providers/index.ts` provides the `EInvoicingDocument` type, the frozen input. The comments say the footer is printed by the browser's page footer rather than the template (see `src/modules/invoicing/providers/pdf.ts`).
- `src/modules/invoicing/model.ts` provides the `InvoiceLine` type, used for `rateType`.
- `src/modules/invoicing/domain/index.ts` provides `asTaxItems`, which converts the document's lines for the tax split.
- Tests are in `src/modules/invoicing/tests/unit/emails.test.ts`.

## Notes
- This file only formats frozen data. Rate totals are reconciled at issue time and are not recomputed.
- **BR-CO-17:** each rate's VAT is rounded once on the rate's total and frozen in `taxSummary`. A line's tax is the rate's goods VAT (summary minus the shipping slice from `shippingByRate`) spread over its lines, so the printed lines add up to the frozen totals.
- Amounts are formatted with `Intl.NumberFormat` in the document's own frozen currency. Fraction digits come from the pinned ISO 4217 table via `minorUnitExponent`, not from runtime CLDR data.
- **Unit price:** it is printed exclusive of VAT (Art. 226(8)). The frozen gross `unitPrice` is divided by `1 + taxRate` and shown with two more decimals than the currency's own.
- `Z` and `E` both mean a 0% rate. `rateType` was added because `taxClass: zero` alone cannot tell zero-rated goods from an exemption. An absent `rateType` means `standard`, which gives `Z`.
- Other EN 16931 categories (reduced rate, reverse charge, export, out-of-scope) are not produced.
- The `category` column applies only to the per-line table. The rate-grouped summary tables are grouped by rate alone.
- A buyer VAT number is printed with the buyer's name and address (Art. 226(4)).
