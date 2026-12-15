---
source: src/modules/shop-tasks/services/notices.ts
source_sha256: 7ee4d7b67444dd4c49cd6b60419df4a5516f766b877629be5c2f64e3a293c9cd
context_sha256: 4488ffe406418d2e1fc28e89166c63ebd7c4231a3e3e69c57030d7c19192a0c8
generated_at: 2026-12-14T14:10:38.937966+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/services/notices.ts

## Purpose
Maps shop domain events to inbox rows: messages to buyers (lost parcel, delayed preorder, back-in-stock, removed cart/wishlist items, and so on) and work notices to staff (purchase holds, return requests). Each function turns an event payload into rows. The `notifications` module does the writing, the cap and the live push. Staff notices add their own routing and link from `../staff-routing`, because `notifications` knows nothing about these codes.

## Key elements
- `shopNotices`: the exported object with one handler per event. Each returns `Promise<void>`.
- `removedFor` (private): builds one `warning` row per user id for `cart.lines_removed`. Both `onCartLinesRemoved` and `onWishlistItemsRemoved` use it, with the codes `shop-tasks.cart-line-removed` and `shop-tasks.wishlist-item-removed`.
- Buyer notices:
  - `onStockAlertSent` writes an `info` row with code `shop-tasks.stock-alert`.
  - `onCartMergeRefused` writes one `warning` row listing all refused lines.
  - `onFulfillmentOrderHoldNoticed` writes `shop-tasks.fulfillment-held`.
  - `onShipmentLost` writes `shop-tasks.shipment-lost`. It carries the reason, the buyer-facing message, the titles still owed and the expected date.
  - `onFulfillmentOrderDelayedNotice` writes `shop-tasks.fulfillment-delayed`. It carries the titles, the agreed date and the optional expected date.
- Staff notices, sent through `notificationsService.notifyStaff`:
  - `onPurchaseHoldPlaced` uses code `shop-tasks.staff.purchase-hold-placed`, a link to `PAGES.heldAccounts`, and dedupe key `purchase-hold-placed:${userId}:${until}`.
  - `onReturnRequested` uses code `shop-tasks.staff.return-requested` and dedupe key `return-requested:${returnId}`.

## Relationships
- `@modules/notifications` (`notificationsService`): `create(...)` writes the buyer rows and `notifyStaff(...)` writes the staff notices.
- `@modules/shop` (`shopDayOf`): converts dates to a shop day for `expectedAt` and `agreedAt`.
- `../staff-routing` (`SHOP_STAFF_ROUTES`, `PAGES`): supplies the route per staff code and the link template for the hold notice.
- `@kernel/events` (`DomainEventMap`): types every payload.
- `@kernel/access/tenant` (`DEPLOYMENT_TENANT_ID`): the tenant for return-request staff notices.
- The related `delayed.ts` service is not referenced in this file's code.

## Notes
- The hold, lost-parcel and delayed-preorder notices write nothing (`Promise.resolve()`) when the event's `userId` is undefined, which is the erased-account case.
- Buyer messages use `warning` severity, except the back-in-stock alert, which is `info`.
- Staff's internal reason or note never reaches the buyer's row. Only the buyer-facing notice or message and the owed titles are passed on.
- `onReturnRequested` skips returns with reason `withdrawal`. A withdrawal is born approved, so it is not announced here, and the digest counts it instead.
- `onPurchaseHoldPlaced` takes its tenant from the event payload, whereas `onReturnRequested` always uses `DEPLOYMENT_TENANT_ID`.
- The `notifyStaff` handlers end in `.then(() => undefined)` to discard the result and return `Promise<void>`.
- The `shopNotices` doc comment says `module.ts` subscribes each handler to its event.
