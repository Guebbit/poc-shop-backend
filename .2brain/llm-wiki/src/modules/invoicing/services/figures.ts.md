---
source: src/modules/invoicing/services/figures.ts
generated_at: 2026-12-14T12:48:05.495175+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/figures.ts

## Purpose
Derives the money a document stands for from an invoice: what a full credit note mirrors, and what a correction cancels and reissues. It is shared by `issue-credit-note.ts` and `correct-invoice`, so a cancelled invoice and its replacement agree to the cent. The file header points to `docs/modules/invoicing.md#correcting-the-buyer`.

## Key elements
- `DocumentFigures` (type): a `Pick` of `FrozenTaxDocument` holding the lines, `shippingCost`, `netTotal`, `taxTotal`, `shippingNetAmount`, `shippingTaxAmount`, `taxSummary`, `shippingByRate` and `grandTotal`.
- `mirrorOf(invoice)`: returns the invoice's own figures unchanged. `shippingCost` is included only when it is defined. A full credit note reverses these figures, and a correction with nothing credited yet reissues them.
- `figuresOfLines(lines, currency)`: builds figures from per-rate gross `CreditLine[]`. It takes the net, tax, shipping and tax-summary values from `creditBreakdownOf`. It computes `grandTotal` with `orderTotal` over `asTaxItems(lines)` and no shipping cost. VAT is extracted the way the invoice did it, so the figures reconcile.
- `remainderOf(invoice, notes)`: returns what the invoice still stands for after credit notes.
  - With no notes, it returns `mirrorOf(invoice)`.
  - Otherwise it calls `remainderLines` with the invoice's `taxSummary`, each note's `taxSummary`, the currency and a localized line title. It then passes the result to `figuresOfLines`.
  - It returns `undefined` when no lines remain.

## Relationships
- `src/modules/invoicing/domain/index.ts`: re-exports `remainderLines`, `asTaxItems` and the `CreditLine` type, which come from the domain files `remainder.ts` and `tax-items.ts`. `credit-shares.ts` is part of the same domain module.
- `src/modules/invoicing/services/credit-breakdown.ts`: `creditBreakdownOf` supplies the net, tax, shipping and tax-summary breakdown.
- `src/modules/orders/index.ts`: exports `orderTotal`, which computes `grandTotal`. `src/modules/orders/domain/totals.ts` is a related neighbor in the orders module.
- `src/infrastructure/i18n/index.ts`: exports `translator`, which renders the `invoicing.document.remainder-line` text. The text names the invoice number and the credit note numbers.
- `src/infrastructure/i18n/context.ts`: a neighbor in the i18n module.
- `src/modules/invoicing/model.ts`: supplies the `InvoiceDocument`, `CreditNoteDocument` and `FrozenTaxDocument` types.
- Callers: `src/modules/invoicing/services/issue-credit-note.ts` and `src/modules/invoicing/services/correct-invoice.ts`.

## Notes
- `remainderOf` returning `undefined` means nothing is left to cancel or reissue. Callers must handle this case.
- The remainder lines are one per VAT rate with something left. Each is titled after its source, citing Art. 226(6) ("a line says what was supplied"). Their VAT is derived the way a partial credit note's is.
- The line title is localized with the invoice's own locale, not the caller's.
