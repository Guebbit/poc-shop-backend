---
source: src/modules/invoicing/services/figures.ts
source_sha256: 880ce6fca0f20a6b173a09f2a044a049d52c0fbd57664d0a0ce1deabd248f191
context_sha256: c9c2d85a3829fc7ff3ef935593357dd6189ae5abe14a22ad7ec3a8e2f95b755f
generated_at: 2026-12-15T06:16:08.596808+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/figures.ts

## Purpose
Computes the monetary figures a document stands for, derived from an invoice. It covers what a full credit note mirrors and what a correction cancels and reissues. Both callers (`issue-credit-note.ts` and `correct-invoice`) share it, so a cancelled invoice and its replacement agree on every cent.

## Key elements
- `DocumentFigures` (type): a `Pick` of `FrozenTaxDocument`. It holds the lines and all totals a document freezes: `lines`, `shippingCost`, `netTotal`, `taxTotal`, `shippingNetAmount`, `shippingTaxAmount`, `taxSummary`, `shippingByRate` and `grandTotal`.
- `mirrorOf(invoice)`: returns the invoice's own figures unchanged. A full credit note reverses exactly these, and a correction with nothing credited reissues exactly these.
- `figuresOfLines(lines, currency)`: builds figures from per-rate gross `CreditLine[]`. It takes the net, tax and shipping breakdown from `creditBreakdownOf`. It computes `grandTotal` with `orderTotal` over `asTaxItems(lines)` and no shipping cost.
- `remainderOf(invoice, notes)`: returns what the invoice still stands for after credit notes.
  - With no notes, it returns `mirrorOf(invoice)`.
  - Otherwise it builds per-rate lines with `remainderLines`. These come from the invoice's `taxSummary` and the notes' `taxSummary` values. Each line is titled with a localized `invoicing.document.remainder-line` string naming the invoice number and the credit note numbers.
  - It returns `undefined` when no lines remain, meaning nothing is left to cancel or reissue.

## Relationships
- `../domain` (`credit-shares.ts`, `remainder.ts`, `tax-items.ts` via the index): supplies `CreditLine`, `asTaxItems` and `remainderLines`.
- `./credit-breakdown`: `creditBreakdownOf` supplies the net, tax and shipping breakdown used in `figuresOfLines`.
- `@modules/orders` (`src/modules/orders/domain/totals.ts`, re-exported via `src/modules/orders/index.ts`): `orderTotal` computes `grandTotal`.
- `@infrastructure/i18n`: `translator` localizes the remainder line title.
- `../model`: provides the `InvoiceDocument`, `CreditNoteDocument` and `FrozenTaxDocument` types.
- `issue-credit-note.ts` and `correct-invoice.ts`: the consumers of these helpers.

## Notes
- Remainder lines derive VAT the way a partial credit note does, and `figuresOfLines` extracts VAT from the gross lines the way the invoice did. This keeps the figures reconcilable.
- `mirrorOf` includes `shippingCost` only when it is defined on the invoice.
- `figuresOfLines` omits `shippingCost`. Shipping appears only through the breakdown's shipping fields.
- The remainder line title cites Art. 226(6), which requires a line to say what was supplied.
