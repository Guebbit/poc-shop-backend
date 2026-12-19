---
source: src/modules/returns/model.ts
source_sha256: fa70c4b616ff40ea0b2618877088df6eacd3dbac01c6292a162c1dd15fce4ec8
context_sha256: e804cc3e53be7b9d5d7d46b4a971604b1c817399440a4d1be3459215ec4c02b9
generated_at: 2026-12-19T12:06:49.053760+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/model.ts

## Purpose
Defines the persisted `Return` record: a request to send goods back, plus a cancellation of an unshipped remainder, and where it stands in its lifecycle. There is one document per request, keyed by `orderId` and never by `userId`. Erasing an account therefore leaves no personal link, as a legal/accounting record under the Art. 17(3)(b)/(e) retention exemption. Lifecycle: `requested → approved → received → closed`, `requested → declined`, or `approved → canceled`. A withdrawal is born `approved` after dispatch and `closed` before it.

## Key elements
- `ReturnLine`: an embedded snapshot of a returned line (`productId`, `quantity`, `title`, frozen gross `unitPrice`, optional `restocked`).
- `ReturnDocument`: the Mongoose document interface. Its fields fall into these groups:
  - Identity: `orderId`, `orderNumber`, `currency`.
  - Classification: `status`, `reason`, `kind` (`return` or `cancellation`), `fulfillmentOrderId`.
  - Request: `note`, `lines`, `returnPostage`, `requestedAt`, `statedVia`, `openedBy`, `policyExceptions`, `preferredRemedy`.
  - Decision: `declineReason`, `declineMessage`, `decidedAt`.
  - Receipt and remedy: `receivedAt`, `remedy`.
  - Money: `handlingDeduction`, `refundAmount`, `shippingRefund`.
  - Proof of sending: `proofOfSendingAt`, `proofCarrier`, `proofReference`, `refundOnProof`.
  - Closing: `closedAt`, `canceledAt`.
  - Timestamps: `createdAt`, `updatedAt`.
- `ReturnModel`: the `Model<ReturnDocument>` type.
- `returnSchema`: the schema, with timestamps. Enums come from `@types`, and money fields use `moneyPath`. `note` is capped at 1000 characters, `declineMessage` at 500, and `proofCarrier` and `proofReference` at 200 each.
- `applyReturnTransform`: serialization produced by `applySerialization`. It normalizes `_id` to `id`, drops `__v`, and omits `shippingRefund` from the wire.
- `returnModel`: the compiled model, registered as `Return`.
- `ReturnOrderLockDocument`, `ReturnOrderLockModel` and `returnOrderLockModel`: a per-order lock row, registered as `ReturnOrderLock`. Its `_id` is the order id and it holds an `openings` counter.

## Relationships
- `@infrastructure/persistence/money-field` supplies `moneyPath` and `moneyPlugin`. Money is stored as Decimal128 and read back as decimal strings.
- `@infrastructure/persistence/serialize` supplies `applySerialization`, used for `applyReturnTransform`.
- `repository.ts` holds the queries. The model's own comments say the repository factory's lean reads are what need `applyReturnTransform`.
- `services/*` hold the rules; the model's comments say queries live in `./repository` and rules in `./services`.
- `index.ts` and `presenter.ts` sit alongside it in the module. The file's own comments say `shippingRefund` is kept off the wire and that `applyReturnTransform` does this.

## Notes
- Indexes: `returns_orderId_createdAt` (the per-order quantity check, the customer's view and the account export), `returns_status_createdAt` (the staff queue) and `returns_status_receivedAt` (the stats on returned units).
- `shippingRefund` is non-zero only on the return or cancellation that took the last unit of the order. It prevents refunding shipping twice.
- The lock row exists because Mongo transactions use snapshot isolation. Two parallel `POST /returns` calls could both read "nothing returned yet" and both commit (write skew). Both `$inc` the lock first, which forces a write-write conflict that the driver retries. The row is never exposed or read back.
- `returnPostage` is frozen at creation from `NODE_RETURN_POSTAGE_PAYER`.
- `note` and `declineMessage` are free text and must never be rendered as HTML. `declineReason` is a code, so it outlives the reaper, while `declineMessage` is unset by it.
- `requestedAt` defaults to now. Staff recording a phone call or letter can set the day the request was made, and deadlines are judged on it.
- `proofCarrier` and `proofReference` are present exactly when `proofOfSendingAt` is.
- `status` moves only through a lifecycle table that lives outside this file.
