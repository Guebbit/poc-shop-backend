---
source: src/modules/returns/model.ts
generated_at: 2026-12-15T06:30:02.918338+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/model.ts

## Purpose
Defines the persisted `Return` — a request to send goods back (or to cancel an unshipped remainder) and where it stands. There is one document per request, keyed by `orderId` and never by `userId`. Erasing an account therefore leaves the record with no personal link, as a legal/accounting record kept under the Art. 17(3)(b)/(e) retention exemption. The file also defines a small internal lock model used when opening returns.

Lifecycle: `requested → approved → received → closed`, or `requested → declined`, or `approved → canceled`. A withdrawal (`reason: withdrawal`) is born `approved` after dispatch and `closed` before.

## Key elements
- `ReturnLine` — an embedded snapshot of one returned line: `productId`, `quantity`, `title`, frozen gross `unitPrice`, and `restocked` (set at receipt).
- `ReturnDocument` — the document interface. Its main groups of fields:
  - Identity: `orderId`, copied `orderNumber`, `currency`.
  - State: `status`, `reason`, `kind` (`return` or `cancellation`).
  - Origin: `fulfillmentOrderId`, `openedBy`, `policyExceptions`, `statedVia`, `requestedAt`.
  - Decision: `declineReason`, `declineMessage`, `decidedAt`, `preferredRemedy`.
  - Receipt: `receivedAt`, `remedy`, `handlingDeduction`.
  - Refund: `refundAmount`, `shippingRefund`, `refundOnProof`.
  - Proof of sending: `proofOfSendingAt`, `proofCarrier`, `proofReference`.
  - Closing: `closedAt`, `canceledAt`.
- `ReturnModel` — the model type.
- `returnSchema` — the Mongoose schema, with timestamps. Money fields use `moneyPath`, and the enums come from `@types`.
- `applyReturnTransform` — built with `applySerialization`. It normalizes `_id` to `id`, drops `__v`, and omits `shippingRefund`.
- `returnModel` — the compiled model, registered as `Return`.
- `ReturnOrderLockDocument`, `ReturnOrderLockModel` and `returnOrderLockModel` — a per-order lock row registered as `ReturnOrderLock`. Its `_id` is the order's id and it has an `openings` counter.

## Relationships
- `src/infrastructure/persistence/money-field.ts` supplies `moneyPath` and `moneyPlugin`. Money is stored as Decimal128, and lean reads return decimal strings.
- `src/infrastructure/persistence/serialize.ts` supplies `applySerialization`, which builds `applyReturnTransform`.
- `src/modules/returns/repository.ts` holds the queries. The transform is described as owed to the repository factory's lean reads.
- `src/modules/returns/services/*` hold the rules. The lock row serves the opening of returns (`POST /returns`).
- `src/modules/returns/presenter.ts` and `src/modules/returns/index.ts` are neighbors in the module. The file does not show how they use the model.

## Notes
- Money fields (`unitPrice`, `handlingDeduction`, `refundAmount`, `shippingRefund`) are decimal strings in the TypeScript types.
- `shippingRefund` is internal. It stops delivery from being refunded twice and is never sent over the wire.
- `returnPostage` is frozen at creation from `NODE_RETURN_POSTAGE_PAYER`.
- `declineReason` is a code, not free text, so it outlives the reaper. `declineMessage` is free text, and the reaper unsets it.
- `note` is free text, capped at 1000 characters. It is never trusted and never rendered as HTML.
- The lock row avoids write skew under Mongo's snapshot isolation. Both concurrent openings `$inc` `openings` first, which causes a write-write conflict the driver retries. The row is never exposed or read back.
- Indexes:
  - `returns_orderId_createdAt` backs the quantity check, the customer's view and the account export.
  - `returns_status_createdAt` backs the staff queue.
  - `returns_status_receivedAt` backs the stats on returned units.
- The header's description of how a withdrawal is opened refers to a `services/withdraw.ts`, which is not among the listed neighbors.
