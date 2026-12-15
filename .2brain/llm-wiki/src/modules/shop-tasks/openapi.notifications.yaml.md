---
source: src/modules/shop-tasks/openapi.notifications.yaml
generated_at: 2026-12-15T06:30:19.546590+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/openapi.notifications.yaml

## Purpose
This OpenAPI 3.1 fragment holds the shop module's additions to the shared notifications contract. These are the buyer-facing messages and the staff work notices that only a shop sends. A project without a shop carries only the five base notices from `notifications` and none of these. Codes follow `shop-tasks.<name>` and `shop-tasks.staff.<name>`. Each code is its own dictionary key in both repos.

## Key elements
- **`x-extends: Notification`**: lists 21 variants to append to `Notification`'s `oneOf` and `discriminator.mapping`.
  - Buyer variants: `NotificationFulfillmentHeld`, `NotificationShipmentLost`, `NotificationStockAlert`, `NotificationFulfillmentDelayed`, `NotificationCartLineRemoved`, `NotificationWishlistItemRemoved`, `NotificationCartMergeRefused`.
  - Staff variants: `NotificationStaffPurchaseHoldPlaced`, `NotificationStaffReturnRequested`, `NotificationStaffOutcomeUnknown`, `NotificationStaffTransfersDue`, `NotificationStaffPreordersLate`, `NotificationStaffDeliveryHoldsOpen`, `NotificationStaffReturnsAwaitingGoods`, `NotificationStaffReturnsProofGoodsLate`, `NotificationStaffReturnsUndecided`, `NotificationStaffLowStock`, `NotificationStaffUnshipped`, `NotificationStaffAwaitingTracking`, `NotificationStaffUndelivered`, `NotificationStaffStaleRefunds`.
- **`ProductTitles`**: a map of locale to product name. It is copied into the notification because the product may be gone by the time it is read.
- **Params schemas** (all `additionalProperties: false`):
  - `CartLineRemovedParams`: `productId`, `titles`.
  - `CartMergeRefusedParams`: `lines[]` of `productId`, `requested`, `titles`. These are the guest-cart lines `POST /cart/merge` could not add at all.
  - `FulfillmentDelayedParams`: `orderId`, `orderNumber`, `fulfillmentOrderId`, `titles[]`, `agreedAt`, optional `expectedAt`.
  - `ShipmentLostParams`: `orderId`, `orderNumber`, `shipmentId`, `reason` (`lost`|`damaged`), optional `message` (max 500), `owed[]`, `expectedAt`.
  - `FulfillmentHeldParams`: `orderId`, `orderNumber`, `fulfillmentOrderId`, `notice` (`check_address`|`delayed`), optional `message` (max 500). It never carries staff's reason.
- **`Notification*` variant schemas**: each has the same shape. Required fields are `id`, `audience`, `code`, `params`, `severity` and `createdAt`. `code` is a single-value enum such as `shop-tasks.fulfillment-held`. `readAt` is optional and absent while unread. The visible variants are `NotificationFulfillmentHeld`, `NotificationShipmentLost`, `NotificationStockAlert` and `NotificationFulfillmentDelayed`.

## Relationships
- **`src/modules/shop-tasks/asyncapi.notifications.yaml`**: the sibling async contract for the same module's notifications.
- **`src/modules/orders/openapi.root.yaml`**: a graph neighbor. No interaction is visible in the shown portion.
- Outside the graph neighbors, the file `$ref`s `NotificationAudience` and `NotificationSeverity` from the `notifications` module's `openapi.yaml` and the `Id` schema from the shared contracts' `openapi.root.yaml`. The `notifications` module owns the base `Notification` union that `x-extends` appends to, and it never names these variants.

## Notes
- Dates (`agreedAt`, `expectedAt`) are days on the shop's calendar (`Shop.timeZone`), not instants.
- Visible `$ref`s are not all the same kind. Some use relative paths and some use `#/components/schemas/...`.
- `NotificationStockAlert` reuses `CartLineRemovedParams` as its `params` in the visible portion.
- The `readAt` description says the badge counts the notifications without it.
- Codes are dictionary keys in both repos, so renaming one is a cross-repo change.
- The header comment points to the extension mechanism in the build docs (`contract-fragmentation.md`, section "extending another module's contract").
