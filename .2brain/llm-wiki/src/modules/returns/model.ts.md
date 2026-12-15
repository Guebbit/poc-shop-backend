---
source: src/modules/returns/model.ts
generated_at: 2026-12-14T14:01:41.074158+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/model.ts

## Purpose
Defines the persisted `Return` record: a request to send goods back, or the cancellation of an unshipped remainder, and where it stands in its lifecycle. There is one document per request, keyed by `orderId` and never by `userId`. Erasing an account therefore leaves the record with no personal link, as a legal/accounting record (GDPR Art. 17(3)(b)/(e) retention exemption, as in `invoicing`). The file also defines a small internal lock model used to serialize concurrent openings.

## Key elements
- `ReturnLine`: embedded snapshot of a returned line (`productId`, `quantity`, frozen `title` and gross `unitPrice`, optional `restocked`).
- `ReturnDocument`: the document interface. It covers:
  - Identity and classification: order reference (`orderId`, `orderNumber`, `currency`), `status`, `reason`, `kind` (`return` or `cancellation`), `fulfillmentOrderId`, `note`, `lines`.
  - Opening: `returnPostage` (frozen at creation), `requestedAt`, `statedVia`, `openedBy`, `policyExceptions`.
  - Decision: `declineReason`, `declineMessage`, `decidedAt`, `preferredRemedy`.
  - Receipt and refund: `receivedAt`, `remedy`, `handlingDeduction`, `refundAmount`, `shippingRefund`.
  - Proof of sending: `proofOfSendingAt`, `proofCarrier`, `proofReference`, `refundOnProof`.
  - Closing: `closedAt`, `canceledAt`.
- `ReturnModel`: the `Model<ReturnDocument>` type.
- `returnSchema`: the Mongoose schema, with timestamps and enum validation from `@types`. Money fields use `moneyPath`, and `moneyPlugin` is applied to the schema.
- Indexes:
  - `returns_orderId_createdAt`: all returns on an order.
  - `returns_status_createdAt`: staff queue.
  - `returns_status_receivedAt`: stats on units returned by receipt day.
- `applyReturnTransform`: serialization from `applySerialization`. It normalizes `_id` to `id`, drops `__v`, and omits `shippingRefund` from output.
- `returnModel`: the compiled model, registered as `Return`.
- `ReturnOrderLockDocument`, `ReturnOrderLockModel`, `returnOrderLockModel`: a per-order lock row (`_id` is the order id, `openings` counter), registered as `ReturnOrderLock`.

## Relationships
- Imports `moneyPath` and `moneyPlugin` from `src/infrastructure/persistence/money-field.ts`. Money fields are stored as Decimal128 and read back as decimal strings.
- Imports `applySerialization` from `src/infrastructure/persistence/serialize.ts` to build `applyReturnTransform`.
- Per its comments, queries live in `repository.ts` and business rules in `services/`. The repository factory's lean reads are what need `applyReturnTransform`.
- The index comments mention `collect` for the account export, which presumably lives in `services/personal-data.ts`.
- The comments mention a reaper that unsets `declineMessage`. Other files in `services/` (create, decide, close, cancel, cancel-remainder, proof, outcome, notify, read) and `presenter.ts` operate on these documents. This file shows no direct interaction with them beyond defining the shapes they use.

## Notes
- Lifecycle: `requested → approved → received → closed`, `requested → declined`, or `approved → canceled`. A withdrawal is born `approved` after dispatch and `closed` before. Per the comments, `status` moves only through a transition table in a separate lifecycle module, and withdrawals are opened by a separate withdraw service.
- `shippingRefund` is internal bookkeeping that stops delivery being refunded twice. It is set non-zero only on the return or cancellation that takes the last unit of the order, and it is stripped from the wire output.
- `declineReason` is a code, so it outlives the reaper. `declineMessage` is free text and is unset by the reaper. `note` is free text and must never be trusted or rendered as HTML.
- `proofCarrier` and `proofReference` are present exactly when `proofOfSendingAt` is. The proof is recorded once.
- `ReturnOrderLock` exists only for its write-write conflict. Mongo transactions use snapshot isolation, so two parallel `POST /returns` calls that each read "nothing returned yet" could both commit (write skew). Both `$inc` the lock row first, so the driver retries the second one and it sees the first one's return. The row is never exposed or read back.
