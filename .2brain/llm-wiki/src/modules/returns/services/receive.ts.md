---
source: src/modules/returns/services/receive.ts
source_sha256: 5a1c9b5d277811a7524a603bb4c15178607af89849cb916fb3e6bbafd28e15ab
context_sha256: 3f00fcee6a1128086a36ebcec189cd768ea2121af832090ea36210c5944fcba9
generated_at: 2026-12-14T14:05:31.243396+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/receive.ts

## Purpose
Implements the "goods arrived" step of a return: `approved → received`, restocking the units, and opening the customer's refund record. It keeps two facts apart. "Received" is a parcel fact, where the status claim and the restock happen in one transaction. "Closed" is a money fact: the refund record is opened in the same transaction, and only the provider call follows the commit. A refused provider call leaves the record open for the payment sweep to retry, and the `PAYMENT_REFUNDED` listener closes the return when the refund lands.

## Key elements
- `ReceiveReturnInput`: staff input with these optional fields:
  - `handlingDeduction`: a decimal kept back from the refund.
  - `lines`: per-product restock counts. Unlisted products restock in full, and 0 marks a broken unit.
  - `remedy`: a `ReturnRemedy`. Absent means refund. The other values are `replace` and `repair`.
  - `paidOutside`: staff already paid the buyer. It requires `create:Refund` as well as `receive:Return`.
- `notReceivable()`: builds the 409 reject (`RETURN_NOT_RECEIVABLE`) for a return not waiting for its goods.
- `badRestock` (private): builds the 422 field error on `lines.<i>.restock`.
- `NO_REFUND` (private): the all-zero `RefundBreakdown` used for replace and repair.
- `Claimed` (private type): the outcome of the transaction. Its variants are `deduction-too-high`, `refused`, `lost` (lost the race) and `received`. The `received` variant carries the document, the breakdown, the `opened` refund record, and `openedOnProof`.
- `stampRestocked` and `restockedLines` (private): write the `lines.<i>.restocked` counts, and build the list of lines that actually go back on sale (quantity > 0).
- `quote(returned, order, earlier, handlingDeduction)` (exported): computes the refund from the return's frozen lines and the order's money. It accounts for the order's other returns, and takes shipping only if this return brings the order whole, and only the part still owed.
- `handOverRemedy` (private): for `replace` it reopens the returned units on the order so they ship again. For `repair` it extends the guarantee by 12 months. A refund does neither. It can throw `ActRefusal`.
- `claimAndRestock` (private): the core transaction, run inside `announceInTransaction`. In order, it:
  - takes the order's lock row and reads all of the order's returns;
  - reuses the existing quote if the proof of sending already opened the refund (`proofOpenedRefund`), and otherwise quotes the refund, or uses `NO_REFUND` for replace and repair;
  - runs the conditional status claim from `returnLifecycle.fromOf('receive')` to `toOf('receive')`.

  The lock row is what stops two racing receipts from both taking the delivery. The visible part of the file ends partway through the status claim, so the rest of the transaction is not described here.

## Relationships
- **`@kernel/outbox`**: `announceInTransaction` wraps the transaction so events are announced with it.
- **`@modules/delivery`**: `cheapestStandardShipping` feeds `quote`, and `ActRefusal` is the failure type for a replacement that cannot ship. The `deliveryService` is used to reopen units for a replacement.
- **`@modules/inventory`**: `inventoryService` is imported for the restock.
- **`@kernel/ability`**: `holds` is imported for permission checks such as `create:Refund`.
- **`@infrastructure/http/response`, `@infrastructure/i18n`**: build the localized 409/422 rejects.
- **`@infrastructure/observability/audit`**: `recordAudit` is imported for audit.
- **`@domain-primitives/money`**: `NO_MONEY`, `padDecimal` and `toMinorUnits` are imported.

## Notes
- The status claim is conditional on `approved`, so the status move and the restock happen once however many staff click.
- Replace and repair move no money and close the return at once, in the receipt's own transaction. `paidOutside` also closes the return in this step, with a refund record opened already settled by hand and no provider call.
- If the proof of sending already opened the refund, receipt neither re-quotes nor opens a second record.
- Remedy rules are framed by the EU consumer guarantee directive (Directive 2019/771, Art. 13). The handling deduction cites Art. 14(2).
