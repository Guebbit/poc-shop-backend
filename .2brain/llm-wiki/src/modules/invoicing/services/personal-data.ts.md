---
source: src/modules/invoicing/services/personal-data.ts
source_sha256: b256c683e1da7027f62717a39305f6596d5da15c9be0b2db110f0337aee036fc
context_sha256: a15b5c0cc46d2628c3d71d3e4d27558ae64a725fa315404da6c8bf033791c737
generated_at: 2026-12-14T12:48:46.152973+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/personal-data.ts

## Purpose
Provides the invoicing module's section of the `POST /account/export` personal-data export (wired in via `personalData` in `module.ts`). It gathers every invoice and credit note issued for an account's orders. It has no `erase` counterpart, because neither collection stores `userId`. Both are keyed only by `orderId`. Once `orders`' `detachUserId` has broken the link on the order itself, there is nothing left to unlink here. The file cites the Art. 17(3)(b)/(e) retention exemption, as documented in `src/modules/orders/model.ts`.

## Key elements
- `collectPersonalData(userId)`: the only export. It returns a promise of `{ invoices: ExportedDocument[]; creditNotes: ExportedDocument[] }`.
  1. It calls `orderService.findOwnOrders(userId)` to get the account's orders.
  2. For each order, it calls `invoicingRepository.findInvoicesByOrderId` and `findCreditNotesByOrderId` in parallel.
  3. It flattens the results and maps each document through `presentExportedDocument`.

## Relationships
- **`src/modules/orders/index.ts`**: supplies `orderService`. `findOwnOrders` is how the account's order ids are found. `src/modules/orders/services/index.ts` is a neighbor but is not imported directly.
- **`../repository`** (`repository.ts`): `invoicingRepository` provides the per-order invoice and credit-note lookups.
- **`../presenter`** (`presenter.ts`): provides `presentExportedDocument` and the `ExportedDocument` type, which shape each output item.
- **`module.ts`**: references this section through its `personalData` entry.
- **Tests**: `correct-invoice.test.ts` and `idempotent-note.test.ts` are graph neighbors. Nothing in this file shows how they use it.

## Notes
- Invoices that a correction cancelled are deliberately included, since each was issued to this buyer.
- The lookups run once per order (N+1 style), parallelised with `Promise.all`.
- Ownership is resolved only through `orders`. This module cannot find documents by `userId` itself.
