---
source: src/modules/returns/services/cancel.ts
source_sha256: 3ef9e32a8d00d9cb0a94f7af770760ba3f7fa4db19d27670814534a4e2313dfa
context_sha256: da443529cb50c1ac227734923e27007118709e9b6d5b91c6d37992dd8432c9fe
generated_at: 2026-12-14T14:03:27.476588+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/cancel.ts

## Purpose
Implements staff cancellation of an approved return whose goods never arrived (`approved → canceled`). It frees the units the return held and stops the order from sitting at `in_progress` forever. It is bookkeeping only: no money, stock, event or mail. `canceled` is distinct from `closed`: it holds no units and counts as no goods back, so the same lines can be returned again.

## Key elements
- `cancelReturn(id, note, context)`: the exported service.
  - In one transaction, it claims the status with `returnRepository.claimStatus`, using `returnLifecycle.fromOf('cancel')` and `toOf('cancel')`. The claim sets `canceledAt` and carries an extra guard filter.
  - If the claim succeeds, it appends a `return_canceled` timeline row to the order, carrying the actor id and `returnId` only.
  - After commit, it records an `ADMIN_RETURN_CANCELED` audit entry with `orderId` and the optional `note`.
  - It then calls `syncReturnStatus` and returns a 200 success containing the canceled return.
  - If the claim fails, it returns the result of `notCancelable`.
- `notCancelable(id)`: internal helper that builds the refusal by re-reading the return.
  - 404 `returns.not-found` if the return does not exist.
  - 409 `RETURN_REFUND_OPEN` if it is still `approved` but `proofOpenedRefund` is true.
  - Otherwise 409 `RETURN_NOT_CANCELABLE`.

## Relationships
- `../repository`: `returnRepository` provides `claimStatus` (conditional write) and `findById`.
- `../domain`: `returnLifecycle` supplies the from/to states, and `PROOF_OPENS_REFUND_FOR` and `proofOpenedRefund` define when a proof of sending opens a refund.
- `../audit` and `@infrastructure/observability/audit`: the action constant and `recordAudit`.
- `@infrastructure/runtime/database`: `withTransaction` supplies the session.
- `@modules/orders`: the order service is used to append the timeline row inside the same transaction.
- `./projection`: `syncReturnStatus` is run on the order after a successful cancel.
- `@infrastructure/http/response` and `@infrastructure/i18n`: build the success and reject responses and the translated messages.
- `../model`: provides the `ReturnDocument` type.

## Notes
- A lost race writes no timeline row, because the claim and the timeline append share one transaction.
- The claim filter refuses cancellation when `proofOfSendingAt` exists and either the `reason` is in `PROOF_OPENS_REFUND_FOR` or `refundOnProof` is true. The check is atomic with the status claim, because a refund opened by proof is owed.
- A parcel lost on the way back is not canceled. The shop bears that risk and the refund may be owed, so such a return is received with a restock count of 0.
- The note is kept only in the audit row, never in the timeline row.
- The audit entry and `syncReturnStatus` run after the transaction commits, so they are not part of it.
