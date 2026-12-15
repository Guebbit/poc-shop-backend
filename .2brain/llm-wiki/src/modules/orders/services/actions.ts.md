---
source: src/modules/orders/services/actions.ts
source_sha256: 631b732e80b9c8809aeb05b2af87e949350468bf1dd071e325156c88e82a1ffd
context_sha256: 7f793c142469ce76a9ba60ac7dd5cdf9090c1435fa50ca6549d5263a3dac0a79
generated_at: 2026-12-14T13:24:23.400850+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/actions.ts

## Purpose
Decides what a given caller may do to an order, so no client re-derives the rules. The state half ("can this order do X in its status") is pure and lives in `../domain`, shared with the write path's guard so flag and guard cannot disagree. This file adds the caller half: permission keys and ownership. It attaches the result as `actions` to a single order's wire shape or to a page of list rows.

## Key elements
- `withActions(order, authContext?)` (exported): presents the order with `presentOrder`, resolves each line's live `current` image with `resolveCurrentImages`, and adds `actions` from `orderActionsOf`. It then calls `carryVersion` so a write that answers with it (e.g. a restore) can stamp the real `ETag`. Returns `Promise<Order>`.
- `withListActions(page, authContext)` (exported): takes a search page of `ExportOrder` rows. It reads the backing documents back in one `$in` query (`orderRepository.findByIds`). For each row it builds a list item with `presentOrderListItem` and `orderActionsOf`. Rows whose document has vanished are dropped. An empty page returns early without a query.
- `orderActionsOf` (internal): the pure core. It reads only the document and the caller's keys, never the database, so a list can call it once per row. It starts from `orderActionsFor(status, actor)`, removes `cancel` once shipped, and merges these:
  - the checkout key gating `pay`
  - `startAndOverrideActions`
  - `withdrawalActions`
  - `recordPayment`
  - `deleteActions`
  - `invoice`, which is `Boolean(order.paidAt)`
  - `forStanding`, applied last
- `startAndOverrideActions`: `process`, `correctAddress`, `correctBilling` and `overrideStatus`. Each is checked against the caller's own key through `callerForSubject` and `holds`, not through the customer/admin split.
  - `process` needs `start:Shipment` and `canProcessOrder(status)`.
  - `correctAddress` and `correctBilling` need `update:Order` plus the matching `canCorrect*` predicate.
  - `overrideStatus` needs `override:Order`. It uses `overridableTargetsFrom` and filters out targets rejected by `shipsAwaitedStock`.
- `withdrawalActions`: offers `withdraw` only to the order's own buyer when `canWithdraw` holds. When `withdrawalRefusalOf` gives a refusal, it is returned as `withdrawBlocked` so a client can show a disabled button with the reason.
- `deleteActions`: `delete`, `hardDelete` and `restore`, gated on the `delete:Order` key. They also use `softDeletable`, `hardDeletable` and `deletedAt`.
- `canRecordPayment`: needs `isPayable(status)` and `create:Payment`.
- `holdsCheckout`: needs `checkout:Cart`.
- `withoutCancelOnceShipped`: sets `cancel` to false when `fulfillment.shipped` is true.
- `forStanding`: for a customer actor, `cancel` stays only if the caller is the buyer. `pay` is always buyer-only.

## Relationships
- `../domain` (`index`, `lifecycle`, `rules`, `billing`, `deletion`, `fulfillment`, `withdrawal`): supplies all the pure state predicates and `OrderActor`. The flag logic itself lives there.
- `@kernel/permissions` (`callerForSubject`) and `@kernel/ability` (`holds`): resolve and test the caller's keys.
- `../repository`: `orderRepository` is used for the batched read in `withListActions`.
- `../model` (`OrderDocument`) and `@infrastructure/persistence/create-repository` (`Lean`): define the `OrderForActions` type, which accepts a hydrated document or a lean row.
- `../presenter` (`presentOrder`, `presentOrderListItem`): produce the wire shapes that `actions` is attached to.
- `@infrastructure/persistence/search` (`PaginatedMeta`): the page metadata, passed through unchanged.
- `@infrastructure/persistence/versioning` (`carryVersion`): copies the edit counter onto the single-order response.
- Sibling services `./current` (`resolveCurrentImages`) and `./scope` (`actorOf`): the first resolves each line's live `current` image, and the second picks the customer or admin lifecycle column.

## Notes
- With no `authContext`, the key-gated flags (`process`, `overrideStatus`, the correct flags, `recordPayment`, and the delete flags) are all false. `pay` is also false, since `holdsCheckout` returns false.
- `invoice` is a proxy: `paidAt` is stamped in the same write as the move to `paid`. The invoice endpoint, owned by `invoicing`, still checks for real and may 404 in the rare gap.
- The ship, deliver and fulfill doors are not computed here. Fulfillment orders and shipments carry their own `actions`, presented by `delivery`.
- A late transfer on a canceled order is not flagged here. That is `PaymentActions.recordLateTransfer`, since `orders` cannot see the payment.
- A cancel of the whole order is withdrawn once anything has shipped. The remainder is canceled per fulfillment order through `returns`.
- `withdraw` is only for the buyer, so an operator reading someone else's order is never offered it.
