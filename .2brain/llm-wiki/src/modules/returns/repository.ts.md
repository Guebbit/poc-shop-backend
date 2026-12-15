---
source: src/modules/returns/repository.ts
source_sha256: a4d40517481cfa3b48eea1a0a187f5e1c0222e3a2a36b2ccc032c6834b4668ba
context_sha256: 3a481681420fa8acf7b6204c974d63327aeb04c852175fd71d1f9853a7db46af
generated_at: 2026-12-14T14:02:51.138987+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/repository.ts

## Purpose
Persistence layer for returns. It exposes the generic CRUD surface built by `createRepository`, plus the primitives the returns services use to drive lifecycle moves: `claimStatus`, a conditional write that makes a status decision exactly-once, and the per-order reads used by the quantity check.

## Key elements
- **`ReturnStamp`** (type): the fields a lifecycle move may write in the same statement as its status (decline reason/message, `decidedAt`, `receivedAt`, `remedy`, `handlingDeduction`, `refundAmount`, proof-of-sending fields, `refundOnProof`, `shippingRefund`, `closedAt`, `canceledAt`). A line's `restocked` is set by its position, as a dotted path.
- **`returnRepository`**: `Repository<ReturnDocument, StoredReturn>` extended with:
  - **CRUD base**: from `createRepository(returnModel, …)` using `applyReturnTransform`. Searchable on `orderId` (ObjectId), exact `status` and `reason`, and sortable by `createdAt`, `status` and `proofOfSendingAt`.
  - **`claimStatus(id, from, to, stamp?, session?, where?)`**: atomically moves a return to `to` only if its current status is in `from` (the `$in` is in the write filter, not a prior read). It stamps `stamp` in the same write, and extra `where` conditions go in the same filter. Returns the updated document, or `null` if the return was not in `from`.
  - **`claimProof(id, stamp, session)`**: stamps proof of sending on a return that has no `proofOfSendingAt` yet. Status must be one of `returnLifecycle.fromOf('receive')`, and the target status stays `approved`. Returns `null` if the return didn't match or already had a proof.
  - **`findByOrderId(orderId, session?)`**: all returns on one order, oldest first (`createdAt`, then `_id`).
  - **`lockOrder(orderId, session)`**: upserts and increments a per-order lock row in `returnOrderLockModel`, so concurrent transactions on the same order conflict on the write.
  - **`findByOrderIds(orderIds)`**: returns on any of the given orders, oldest first (described as the account export's read).
  - **`scrubFreeTextBefore(cutoff)`**: `$unset`s `note` and `declineMessage` on returns with `updatedAt <= cutoff` that still hold either field. Returns the modified count.
  - **`sumReceived(window, group, productId?)`**: aggregation for stats. It matches returns whose status is in `BACK_RETURN_STATUSES` and whose `receivedAt` falls in `[from, to)`, then unwinds `lines`, optionally filters to one product, and applies the caller's `$group`.

## Relationships
- `infrastructure/persistence/conditional-status` supplies `updateStatusIfIn`, which `claimStatus` and `claimProof` delegate to.
- `infrastructure/persistence/create-repository` supplies `createRepository`, `toObjectId` and the `Repository` type for the base CRUD surface and id conversion.
- `infrastructure/persistence/report` supplies the `ReportWindow` type for `sumReceived`.
- `model.ts` supplies `returnModel`, `returnOrderLockModel`, `applyReturnTransform` and the `ReturnDocument` type.
- `domain` supplies `BACK_RETURN_STATUSES`, `returnLifecycle` (`fromOf('receive')`) and the `ReturnStatus` type.
- `presenter.ts` supplies the `StoredReturn` type used as the repository's stored shape.
- The `services/*` modules (cancel, cancel-remainder, close, create, decide, digest, notify, options) are its neighbors in the dependency graph. This file's own header says the service drives lifecycle moves through `claimStatus`, but the file does not show which service calls which method.

## Notes
- Exactly-once semantics come from putting the status condition inside the update filter. The loser of a race gets `null`, so callers must handle that.
- `lockOrder` only works inside a transaction. The doc comment says the driver re-runs the losing transaction after the winner commits, and that a lock outside a transaction would lock nothing.
- `claimProof` doesn't change the status. It is guarded by the receive window and the absence of an existing proof.
- `scrubFreeTextBefore` passes `timestamps: false` so the wipe doesn't bump `updatedAt`, which is the clock its own filter reads. Its filter only matches returns that still hold text, so a rerun matches nothing.
