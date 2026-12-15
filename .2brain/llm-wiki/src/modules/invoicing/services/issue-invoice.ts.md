---
source: src/modules/invoicing/services/issue-invoice.ts
source_sha256: 23fe65ff8e64f8f3d3b8c7f14d98286e37204f13794edcfadfc5dc144a66c1de
context_sha256: 641924552c5678d8b2ec24b2b5563327dc6663a050f8f327b140ab42d44df550
generated_at: 2026-12-15T06:16:39.347475+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/issue-invoice.ts

## Purpose
Freezes a paid order into its invoice. It is the one write the invoicing module makes in response to `ORDER_STATUS_CHANGED` (`to: 'paid'`), called from `module.ts`'s listener. It is idempotent. Redelivered events and racing settlements can both attempt issuance, and only one invoice survives. The invoice number is allocated and the invoice inserted in a single transaction. If the insert hits a duplicate-key error, the transaction aborts, the number is released, and the loser reads the winner's invoice.

## Key elements
- `issueInvoice(order)` is the main entry point.
  - It returns `undefined` for an order with no items.
  - Otherwise it computes `orderTaxBreakdown`, mints the invoice `_id` and the `issuedAt` date before the transaction, and reads the order's billing address through `orderService.billingAddressOf`.
  - Inside `withTransaction` it allocates a number with `allocateInvoiceNumber`. It then inserts the invoice via `invoicingRepository.insertInvoice` and appends an `invoice_issued` timeline entry to the order in the same session.
  - On failure, `.catch(readWinner(...))` returns the existing invoice for the order.
- `frozenSeller()` snapshots the operator identity (`operatorIdentity()`) into an `InvoiceSeller`. `vatNumber` is included only when present.
- `buyerOf(address)` maps an order billing address to an `InvoiceParty`. It copies the postal fields and the VAT number if defined, and omits the phone number.
- `findInvoiceForOrder(orderId)` returns the live invoice for an order, or `null`. It is a thin wrapper over `invoicingRepository.findInvoiceByOrderId`.
- `frozenLines` is private. It copies each order item's product id, title, quantity, unit price, tax rate and, if set, `rateType`.

## Relationships
- `src/infrastructure/runtime/database.ts` provides `withTransaction`, which wraps number allocation, insert and timeline append.
- `src/modules/invoicing/repository.ts` supplies `invoicingRepository` (`insertInvoice`, `findInvoiceByOrderId`).
- `src/modules/invoicing/services/numbering.ts` supplies `allocateInvoiceNumber` and `readWinner`.
- `src/modules/invoicing/pii.ts` supplies `encryptInvoiceParty`. The buyer address is re-encrypted under the invoice's own id (`'invoice'`, `_id`).
- `src/modules/invoicing/model.ts` defines the `InvoiceDocument`, `InvoiceLine`, `InvoiceParty` and `InvoiceSeller` types.
- `src/modules/orders/index.ts` supplies `orderService`, `orderTaxBreakdown`, `orderTotal` and `OrderDocument`. `orderTotal` is the same function used by `applyOrderTotals` in `src/modules/orders/model.ts`.
- `src/modules/shop/index.ts` supplies `shopTimezone()`. The `operatorIdentity` import comes from `@modules/site`.
- `src/modules/invoicing/services/issue-credit-note.ts` uses `findInvoiceForOrder` to read the invoice a credit note corrects.
- `GET /orders/{id}/invoice` also uses `findInvoiceForOrder` as its existence check.

## Notes
- The `_id` and `issuedAt` are created outside the transaction on purpose. If the driver re-runs the transaction, a retry reuses the same id and date.
- Invoice lines store only the frozen inputs (price, rate, rate type). The net/tax/gross split is not stored per line. It is re-derived with `orderTaxBreakdown`.
- The buyer address is the order's own `billingAddress`, not the ship-to address. A digital-only order has no ship-to address at all. If the order has no billing address, the invoice omits it.
- The invoice locale is `order.items[0].locale`.
- `grandTotal` comes from `orderTotal(order)`, not from a hand-built sum.
