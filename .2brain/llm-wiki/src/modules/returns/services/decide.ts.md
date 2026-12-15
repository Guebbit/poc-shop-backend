---
source: src/modules/returns/services/decide.ts
source_sha256: 4b9841f7a0197521149e09a6869383977789b79935b18358e09fd4e31e4c2588
context_sha256: ffe3dde7b3fc550966b2cd686a7dfa45ba803e76f60bf58e8ec0af99b280ce7b
generated_at: 2026-12-14T14:03:44.927889+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/decide.ts

## Purpose
Handles staff's answer to a return request: approve it or decline it with a reason. Each decision is a single conditional write from `requested` (the lifecycle's `approve`/`decline` events), so two staff members deciding the same request can't both win; the loser gets a "not decidable" response. Withdrawals never come through here, since they are opened already decided.

## Key elements
- `approveReturn(id, context)`: approves a return by calling `decide` with an empty stamp.
- `declineReturn(id, decline, context)`: declines a return. If the reason is `other` and no message is given, it returns a 422 field error on `message` before writing anything. Otherwise it stamps `declineReason` and, if present, `declineMessage`.
- `decide` (internal): the shared path. Inside `withTransaction` it:
  1. Calls `returnRepository.claimStatus(id, returnLifecycle.fromOf(event), to, {...stamp, decidedAt}, session)`.
  2. If the claim won, appends an order timeline row (`return_approved` or `return_declined`) via `orderService.appendTimeline`.
  3. Enqueues a `RETURN_DECIDED` outbox event (`returnId`, `orderId`, `decision`).
  
  A won claim goes on to `settleDecision`. A lost claim goes to `notDecidable`.
- `settleDecision` (internal): runs after the transaction commits. It calls `nudgeOutbox()`, reads the order, records an audit row, runs `syncReturnStatus` on the order, and returns a 200 success with the decided return.
- `notDecidable` (internal): re-reads the return to choose the error. It returns 409 with `ERROR_CODES.RETURN_NOT_DECIDABLE` if the return exists, or 404 if it doesn't.

## Relationships
- `../repository` (`returnRepository`): provides `claimStatus` (the atomic conditional transition) and `findById`.
- `../domain` (`RETURN_EVENTS`, `returnLifecycle`): supplies the target status (`to`) and the allowed source status for each event.
- `@infrastructure/runtime/database` (`withTransaction`) and `@kernel/outbox` (`enqueueOutboxEvent`, `nudgeOutbox`): the timeline write and the outbox event commit atomically with the decision.
- `../events` (`RETURN_DECIDED`): the event name enqueued on the outbox.
- `@modules/orders` (`orderService`, `buyerIdOf`, `ownOrderFlag`): appends the order timeline, reads the order, and flags in the audit metadata whether the staff member is the order's buyer (`ownOrder`).
- `@infrastructure/observability/audit` (`recordAudit`) with `../audit` (`returnsAuditActions`): writes `ADMIN_RETURN_APPROVED` or `ADMIN_RETURN_DECLINED` audit rows.
- `./projection` (`syncReturnStatus`): updates the order's projection of the return status.
- `@infrastructure/http/response` (`generateSuccess`, `generateReject`, `fieldError`), `@infrastructure/i18n` (`t`), and `@api/error-codes`: build the responses and localized messages.
- `@infrastructure/adapters/logger`: logs a failed order read during settlement.

## Notes
- The customer's mail is not sent here. It rides on the `return.decided` outbox event.
- The audit row and projection sync run after the commit. If the order read fails, the error is logged and the audit row is still written, just without the `ownOrder` flag.
- `notDecidable` only picks the error message. The decision itself was already made by the conditional write.
- A decline's reason is stored on the return itself, where `reap:returns` owns its clock.
- `to` is taken from `RETURN_EVENTS[event]` rather than `toOf`, so its type is the narrow `'approved' | 'declined'` literal that the event payload needs.
