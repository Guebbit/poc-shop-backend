---
source: src/modules/invoicing/services/issue-invoice.ts
generated_at: 2026-12-19T11:33:49.730401+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/issue-invoice.ts

## Purpose
Freezes a paid order into a numbered invoice. It is the one write the invoicing module makes in response to `ORDER_STATUS_CHANGED` (`to: 'paid'`), called from `module.ts`'s listener. It is idempotent. A redelivered event or two settlements racing the same order both attempt it, and only one invoice results.

## Key elements
- `issueInvoice(order)` is the main entry point. It returns the invoice, or `undefined` if the order has no items.
  - It computes the tax breakdown with `orderTaxBreakdown`.
  - It mints the invoice `_id` and `issuedAt` before the transaction, so a driver retry reuses them.
  - Inside `withTransaction`, it allocates a number, inserts the invoice, and appends an `invoice_issued` timeline entry to the order. All three commit or abort together.
  - On failure, `.catch(readWinner(...))` returns the winning invoice instead of a duplicate.
- `frozenSeller()` is an exported function. It snapshots the operator identity (`operatorIdentity()`) at each issue. Only `vatNumber` is optional.
- `buyerOf(address)` is an exported function. It maps the order's billing address to an `InvoiceParty`: five postal fields plus a VAT number if present. It leaves out the phone number.
- `frozenLines(order)` is internal. It copies each line's product id, title, quantity, unit price, tax rate, and `rateType` (only if set). It stores no net/tax/gross split per line.
- `findInvoiceForOrder(orderId)` returns the live invoice for an order, or `null`. It is a thin wrapper over `invoicingRepository.findInvoiceByOrderId`.

## Relationships
- `src/infrastructure/runtime/database.ts`: supplies `withTransaction`, which wraps the number allocation, insert, and timeline append.
- `src/modules/invoicing/services/numbering.ts`: supplies `allocateInvoiceNumber` (called inside the transaction) and `readWinner` (the duplicate-race recovery).
- `src/modules/invoicing/repository.ts`: `insertInvoice` writes the invoice. `findInvoiceByOrderId` backs `findInvoiceForOrder`.
- `src/modules/invoicing/pii.ts`: `encryptInvoiceParty` re-encrypts the buyer address under the invoice's own id (`'invoice'`, `_id`).
- `src/modules/invoicing/model.ts`: supplies the `InvoiceDocument`, `InvoiceLine`, `InvoiceParty`, and `InvoiceSeller` types.
- Orders module (`src/modules/orders/index.ts`, `src/modules/orders/services/index.ts`, `src/modules/orders/model.ts`, `src/modules/orders/domain/totals.ts`): the file imports `orderService`, `orderTaxBreakdown`, `orderTotal`, and the `OrderDocument` type from `@modules/orders`. It calls `orderService.billingAddressOf` and `orderService.appendTimeline`.
- `src/modules/shop/index.ts`: `shopTimezone()` supplies the stored timezone.
- `src/modules/invoicing/services/issue-credit-note.ts`: uses `findInvoiceForOrder` to read the invoice it corrects.

## Notes
- The order's own frozen `billingAddress` is used as the buyer address, not the ship-to address. A digital-only order has no ship-to.
- The invoice locale is `order.items[0].locale`.
- `grandTotal` comes from `orderTotal(order)`, the same function used by the order model and the placed-order email. It is never a hand-composed sum.
- The race loser's duplicate-key error aborts the transaction, so its allocated number is released. Only the winner's row is kept.
- `emails.ts#buildVatBlock` re-derives per-line net/tax/gross from the stored fields through `orderTaxBreakdown`.
