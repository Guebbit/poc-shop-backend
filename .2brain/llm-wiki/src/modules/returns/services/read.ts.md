---
source: src/modules/returns/services/read.ts
source_sha256: 52b8674b2d3a84cf643ead6562ad284d6650f0922bcf38735b6ab80fe4fdf2ee
context_sha256: 303dd0d6871c73d23786f09a81afec92e10d29706c46bfeb3c1bec47529cd355
generated_at: 2026-12-14T14:05:11.169335+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/read.ts

## Purpose
Read side of the returns module. It lists and fetches returns according to who is asking: staff holding `read:Return` see every return, while anyone else sees only returns on their own orders. A return is keyed by `orderId`, never `userId`, so ownership comes from the order. The file also computes the per-return `actions` flags that tell clients what the caller may do.

## Key elements
- `ReturnFilters`: the filters `GET /returns` accepts (`page`, `pageSize`, `orderId`, `status`, `reason`, `proofOfSending`, `sort`).
- `StatusOnly` (internal): the slice of a return that action computation reads (`status`, `reason`, `proofOfSendingAt`, `refundOnProof`).
- `isStaff(authContext)` (internal): true if the caller holds `read` on `Return`.
- `actionsForCaller(authContext)` (internal): resolves the caller's abilities once, then returns a pure function from a return to `ReturnActions`. The flags are `approve`, `decline`, `receive`, `recordProof`, `close` and `cancel`. Each requires the matching permission (`update` or `receive`) and a lifecycle status that allows the act.
- `withActions(returned, authContext)`: exported. Presents a `ReturnDocument` as a `Return` with `actions` attached.
- `listReturns(filters, authContext)`: exported. Returns `{ items: ReturnListItem[]; meta: PaginatedMeta }`.
  - It builds an exact-match filter from `status`, `reason` and `proofOfSending` (as a `proofOfSendingAt` `$exists` check).
  - Staff search unscoped. Other callers are scoped to `orderId` in `orderService.ownLiveOrderIds(authContext.id)`.
  - Rows are presented with `presentReturnListItem` and the caller's actions.
- `getReturn(id, authContext)`: exported. Returns a `ResponseSuccess<Return>` or a `ResponseReject`. It answers 404 (`returns.not-found`) both when the return doesn't exist and when a non-staff caller doesn't own its order.

## Relationships
- `../repository` (`returnRepository`): `search` for lists and `findById` for single reads. `../model` supplies `ReturnDocument`.
- `../presenter`: `presentReturn` and `presentReturnListItem` shape the output.
- `../domain` (`index`, `lifecycle`, `refund-due`): supplies the lifecycle used to gate each action, `proofOpenedRefund` (which blocks `cancel` when a refund was opened by the proof), and the `ReturnReason` and `ReturnStatus` types.
- `@kernel/permissions` and `@kernel/ability`: `callerForSubject` and `holds` decide staff status and action permissions.
- `@modules/orders` (`orderService`): `ownLiveOrderIds` scopes non-staff lists to the caller's orders.
- `./ownership` (`ownOrder`): checks order ownership in `getReturn`.
- `@infrastructure/http/response`: `generateSuccess` and `generateReject` build the responses.
- `@infrastructure/i18n`: `t` translates the not-found message.
- `@infrastructure/persistence/search`: supplies the `PaginatedMeta` type.
- `src/modules/payments/tests/unit/dispute-end.test.ts` is listed as a graph neighbor, but this file shows no direct interaction with it.

## Notes
- A non-staff caller who passes an `orderId` outside their own orders gets an empty page, not someone else's rows.
- Customers get all-false `actions` here because they hold none of the permission keys. Their own entry point is `GET /returns/options`.
- `recordProof` is only available while the return is awaiting its goods and has no `proofOfSendingAt`.
- `cancel` mirrors the refusal made by the cancel door: it is false when `proofOpenedRefund` is true, because that refund is owed.
- `getReturn` decides visibility first, so "not yours" and "missing" give the same 404 and `withActions` is called in one place.
