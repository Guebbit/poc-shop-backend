---
source: src/modules/invoicing/services/issue-invoice.ts
generated_at: 2026-12-14T12:48:36.297155+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/issue-invoice.ts

## Purpose
Freezes a paid order into its invoice. It is the one write the invoicing module makes in response to `ORDER_STATUS_CHANGED` (`to: 'paid'`), and `module.ts`'s listener delegates to it. It is idempotent. If an event is redelivered, or two settlements race on the same order, only one invoice is created. The loser's duplicate-key error aborts its transaction, so its number is released, and it then reads the winner's row.

## Key elements
- **`issueInvoice(order)`** is the main entry point.
  - It returns `undefined` for an order with no items.
  - Otherwise it computes the tax breakdown with `orderTaxBreakdown`.
  - It mints the invoice `_id` and the `issuedAt` instant before the transaction, so a driver retry reuses them.
  - Inside `withTransaction` it allocates a number, inserts the invoice, and appends an `invoice_issued` timeline entry to the order.
  - On failure, `.catch(readWinner(...))` falls back to the existing invoice for the order.
- **`frozenSeller()`** snapshots the operator identity (`operatorIdentity()`) at each issue. `vatNumber` is the only optional field.
- **`buyerOf(address)`** maps the order's billing address to an `InvoiceParty`. It copies the five postal fields plus `vatNumber` when present, and it leaves out the phone number.
- **`frozenLines(order)`** (private) copies the product id, title, quantity, unit price and tax rate from each line, plus `rateType` when it is set. It does not store the net/tax/gross split per line.
- **`findInvoiceForOrder(orderId)`** returns the live invoice for an order, or `null`. It is a thin wrapper over `invoicingRepository.findInvoiceByOrderId`.

## Relationships
- **`src/infrastructure/runtime/database.ts`**: provides `withTransaction`, which wraps number allocation, insert and timeline append in a single transaction.
- **`src/modules/orders/index.ts`, `src/modules/orders/model.ts`, `src/modules/orders/services/index.ts`, `src/modules/orders/domain/totals.ts`**:
  - Supply the `orderService` calls (`billingAddressOf`, `appendTimeline`), the `orderTaxBreakdown` and `orderTotal` helpers, and the `OrderDocument` type.
  - `grandTotal` uses `orderTotal(order)` so it matches what the order itself charged.
- **`src/modules/invoicing/services/numbering.ts`**: provides `allocateInvoiceNumber(issuedAt, session)` and `readWinner`.
- **`src/modules/invoicing/repository.ts`**: `invoicingRepository.insertInvoice` and `findInvoiceByOrderId`.
- **`src/modules/invoicing/pii.ts`**: `encryptInvoiceParty` re-encrypts the buyer block under the invoice's own id.
- **`src/modules/invoicing/model.ts`**: supplies the `InvoiceDocument`, `InvoiceLine`, `InvoiceParty` and `InvoiceSeller` types.
- **`src/modules/shop/index.ts`**: `shopTimezone()` supplies the stored timezone.
- **`src/modules/invoicing/services/issue-credit-note.ts`**: uses `findInvoiceForOrder` to read the invoice a credit note corrects.
- `operatorIdentity()` from `@modules/site` is the source for the seller block. It is not among the listed neighbors.

## Notes
- The buyer address is the order's own frozen `billingAddress`, not the ship-to address, because digital-only orders have no ship-to. If the order has no billing address, the invoice omits `billingAddress`.
- The invoice `locale` is `order.items[0].locale`, the language frozen at checkout.
- Tax figures (`netTotal`, `taxTotal`, shipping amounts, `taxSummary`, `shippingByRate`) are stored at invoice level from `orderTaxBreakdown`. `emails.ts#buildVatBlock` re-derives per-line figures from the stored line fields, so they are not stored on each line.
- The order's own address is encrypted under the order's id. The invoice stores its own copy, encrypted under the invoice `_id`.
- The seller block is frozen at issue time and never re-read once the invoice exists.
