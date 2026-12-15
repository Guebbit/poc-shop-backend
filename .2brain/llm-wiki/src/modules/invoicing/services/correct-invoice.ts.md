---
source: src/modules/invoicing/services/correct-invoice.ts
source_sha256: f60e6c346da95e93933684f67024265661b185d004d0c7b0623858443e0fbc6e
context_sha256: 414fb7858dee9e598b43cdd3d2c6dcfc889ad4045a00098ae7c0dc35087c79a9
generated_at: 2026-12-14T12:47:52.358209+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/services/correct-invoice.ts

## Purpose
Cancels an order's live invoice and reissues it to the corrected buyer after staff change the billing address. It issues a credit note and a replacement invoice with identical figures, so no money moves and the books net to zero. It is the work done by the `order.billing_corrected` listener in `module.ts`.

## Key elements
- `correctInvoice(orderId, eventId)` is the only export. It loads the live invoice and the order, and returns `undefined` if either is missing. It builds a `Correction` before the transaction opens, so a driver retry reuses the same ids and instant. It then runs `correctWithin` inside `withTransaction` and returns the credit note found by `correctionKey`. If the transaction fails, it falls back to `readWinner`. It is marked `@internal` and is deliberately not on `invoicingService`.
- `correctWithin(correction, session)` is the unit of work. In order, it:
  - re-checks that the invoice is still the order's live one;
  - reads the credit notes and computes the remainder with `remainderOf`;
  - allocates a credit note number, inserts the credit note, and marks the old invoice `corrected`;
  - allocates an invoice number and inserts the replacement invoice;
  - appends an `invoice_corrected` timeline entry to the order.
- `cancellingCreditNote(...)` builds the credit note (reason `correction`). It keeps the OLD buyer block, decrypted under the invoice's id and re-encrypted under the note's id. It uses the invoice's timezone and seller.
- `replacementInvoice(...)` builds the new invoice. It uses the corrected buyer (encrypted under the new invoice's id), `shopTimezone()` and a freshly read `frozenSeller()`.
- `Correction` is the internal interface that carries the prepared inputs: invoice, buyer, `correctionKey`, `issuedAt`, and the pre-generated note and invoice `_id`s.

## Relationships
- `src/modules/invoicing/services/issue-invoice.ts`: supplies `findInvoiceForOrder`, `buyerOf` and `frozenSeller`.
- `src/modules/invoicing/services/numbering.ts`: supplies `allocateCreditNoteNumber`, `allocateInvoiceNumber` and `readWinner`.
- `src/modules/invoicing/services/figures.ts`: supplies `remainderOf` and the `DocumentFigures` type.
- `src/modules/invoicing/repository.ts`: `invoicingRepository` handles all reads and writes of invoices and credit notes, always with the session.
- `src/modules/invoicing/pii.ts`: `encryptInvoiceParty` and `decryptInvoiceParty` protect billing addresses.
- `src/modules/invoicing/model.ts`: provides the document and party types.
- `src/infrastructure/runtime/database.ts`: provides `withTransaction`.
- `src/modules/orders/index.ts`: exposes `orderService`, whose `getById`, `billingAddressOf` and `appendTimeline` are used here.
- `src/modules/shop/index.ts`: exposes `shopTimezone`.
- `src/modules/invoicing/module.ts`: its listener calls `correctInvoice`.
- `src/modules/invoicing/tests/integration/correct-invoice.test.ts`: the integration test for this file.

## Notes
- **Single transaction:** the credit note, the invoice flip, the new invoice and the timeline row commit together, so the gap-free numbering loses no number.
- **Idempotency:** a redelivered event is a no-op through the credit note's `correctionKey`, which is the outbox event id. With no `eventId` (a plain in-process emit), a random ObjectId is used as the key.
- **Remainder:** what is cancelled is the invoice minus the credit notes already issued for it. If nothing is left, nothing is issued.
- **Concurrency:** the remainder is read inside the transaction on purpose. A concurrent refund writes the same credit-note counter, so the loser retries, and the two cannot credit the same money. The live-invoice check comes first so a correction that lost to another one is not silently dropped as "nothing left". It throws, and the event is retried against the newer invoice.
- **No invoice yet:** the call is a no-op, because the future invoice will freeze the corrected address.
- **No billing address:** the replacement invoice is issued without a `billingAddress`.
