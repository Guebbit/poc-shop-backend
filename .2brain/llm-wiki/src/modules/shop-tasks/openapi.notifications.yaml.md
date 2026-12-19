---
source: src/modules/shop-tasks/openapi.notifications.yaml
source_sha256: a6573a1b737d396a3f5607ab08e35d6e40c0ba1998741cb55c8097f15d67570c
context_sha256: 22aa8c7522a7602921a7582e58efac64d0f3b3e8dd2f48727a8d474c604cd6c4
generated_at: 2026-12-19T12:09:29.261280+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/openapi.notifications.yaml

## Purpose
This is the shop-tasks module's extension of the notifications contract. It defines the buyer-facing messages and the staff work notices that only a shop sends. A project without a shop module keeps the five base notices from `notifications` and none of these. Codes are namespaced `shop-tasks.<name>` for buyer notices and `shop-tasks.staff.<name>` for staff notices. Each code is its own dictionary key in both repos.

## Key elements
- **`x-extends: Notification`**: lists 21 variants to append to `Notification`'s `oneOf` and `discriminator.mapping`.
  - Buyer variants (7): `NotificationFulfillmentHeld`, `NotificationShipmentLost`, `NotificationStockAlert`, `NotificationFulfillmentDelayed`, `NotificationCartLineRemoved`, `NotificationWishlistItemRemoved`, `NotificationCartMergeRefused`.
  - Staff variants (14): `NotificationStaffPurchaseHoldPlaced`, `...ReturnRequested`, `...OutcomeUnknown`, `...TransfersDue`, `...PreordersLate`, `...DeliveryHoldsOpen`, `...ReturnsAwaitingGoods`, `...ReturnsProofGoodsLate`, `...ReturnsUndecided`, `...LowStock`, `...Unshipped`, `...AwaitingTracking`, `...Undelivered`, `...StaleRefunds`.
- **`ProductTitles`**: a map of locale to product name. It is copied into the notification because the product may be gone by the time it's read.
- **Params schemas** (all `additionalProperties: false`):
  - `CartLineRemovedParams`: `productId` and `titles`.
  - `CartMergeRefusedParams`: `lines[]`, each with `productId`, `requested` (integer, minimum 1) and `titles`. These are guest-cart lines that `POST /cart/merge` could not add at all.
  - `FulfillmentDelayedParams`: `orderId`, `orderNumber`, `fulfillmentOrderId`, `titles[]` and `agreedAt`. `expectedAt` is optional. Both dates are `date` values on the shop's calendar (`Shop.timeZone`).
  - `ShipmentLostParams`: `orderId`, `orderNumber`, `shipmentId` and `reason` (`lost` or `damaged`). `message` (max 500 characters), `owed[]` and `expectedAt` are optional.
  - `FulfillmentHeldParams`: `orderId`, `orderNumber`, `fulfillmentOrderId` and `notice` (`check_address` or `delayed`). `message` (max 500 characters) is optional. It never carries staff's reason.
- **`Notification*` variant schemas**: each has the same envelope of `id`, `audience`, `code`, `params`, `severity` and `createdAt`, plus an optional `readAt`. `code` is a single-value enum, which acts as the discriminator value. Visible examples:
  - `NotificationFulfillmentHeld` has code `shop-tasks.fulfillment-held`.
  - `NotificationShipmentLost` has code `shop-tasks.shipment-lost`.
  - `NotificationStockAlert` has code `shop-tasks.stock-alert`. It is sent once, then the request is gone.
  - `NotificationFulfillmentDelayed` has code `shop-tasks.fulfillment-delayed`.

## Relationships
- **`src/modules/notifications/openapi.yaml`**: this file extends it. The base contract does not name these variants, and `x-extends` appends them to `Notification`. The variants reference `NotificationAudience` and `NotificationSeverity` from the base file's `components/schemas`.

## Notes
- The dependency runs one way only. `notifications` never references shop-tasks.
- `NotificationStockAlert` reuses `CartLineRemovedParams` (`productId` and `titles`) for its `params`.
- Every variant sets `additionalProperties: false`, so new fields must be added to the schema explicitly.
- `readAt` is absent while a notification is unread, and the badge counts the notifications without it.
- The file content shown is truncated, so the schemas for the remaining variants (cart-line-removed, wishlist, merge-refused and all staff notices) are not described here.
