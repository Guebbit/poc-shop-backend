---
source: src/modules/shop-tasks/openapi.notifications.yaml
generated_at: 2026-12-14T14:09:46.168124+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/openapi.notifications.yaml

## Purpose
This is the shop-tasks module's extension of the notifications API contract. It defines the buyer-facing messages and staff work notices that only a shop sends. Through `x-extends`, each variant is appended to the base `Notification` schema (its `oneOf` and `discriminator.mapping`). The base `notifications` module never names these variants, so a project without a shop-tasks module carries only the five base notices. Codes are `shop-tasks.<name>` for buyer messages and `shop-tasks.staff.<name>` for staff notices. The header says a code is its own dictionary key in both repos.

## Key elements
- **`x-extends.Notification`**: lists 21 variants to append. Seven are buyer-facing: `NotificationFulfillmentHeld`, `NotificationShipmentLost`, `NotificationStockAlert`, `NotificationFulfillmentDelayed`, `NotificationCartLineRemoved`, `NotificationWishlistItemRemoved` and `NotificationCartMergeRefused`. Fourteen are `NotificationStaff*` notices, such as `NotificationStaffPurchaseHoldPlaced`, `NotificationStaffReturnRequested`, `NotificationStaffOutcomeUnknown`, `NotificationStaffTransfersDue`, `NotificationStaffLowStock`, `NotificationStaffUnshipped` and `NotificationStaffStaleRefunds`.
- **`ProductTitles`**: a map of locale to product name. It is copied into the notification because the product may be gone by the time it is read.
- **Params schemas**: each is `additionalProperties: false`.
  - `CartLineRemovedParams` has `productId` and `titles`. `NotificationStockAlert` also uses it.
  - `CartMergeRefusedParams` has a `lines` array of `{productId, requested, titles}`, covering guest-cart lines that `POST /cart/merge` could not add at all (`removed` or `cart_full`).
  - `FulfillmentDelayedParams` has `orderId`, `orderNumber`, `fulfillmentOrderId`, `titles`, `agreedAt` and an optional `expectedAt`. Dates use `format: date` and are days on the shop's calendar (`Shop.timeZone`).
  - `ShipmentLostParams` has `orderId`, `orderNumber`, `shipmentId`, `reason` (`lost` or `damaged`), an optional `message` (max 500 characters), and optional `owed` titles and `expectedAt`.
  - `FulfillmentHeldParams` has `orderId`, `orderNumber`, `fulfillmentOrderId`, `notice` (`check_address` or `delayed`) and an optional `message` (max 500 characters). Its description says it never carries staff's reason.
- **`Notification*` variant schemas**: each has the same shape.
  - Required fields are `id`, `audience`, `code`, `params`, `severity` and `createdAt`. `readAt` is optional and is absent while unread.
  - `code` is a single-value enum such as `shop-tasks.fulfillment-held`, which acts as the discriminator value.
  - `params` points at the matching params schema.

## Relationships
- **`src/modules/orders/openapi.root.yaml`**: no direct reference is visible in the visible part of this file. Its relationship is not shown here.
- **`src/modules/shop-tasks/asyncapi.notifications.yaml`**: the sibling async contract for the same notifications. The header's remark that a code is its own dictionary key "in both repos" is the only visible tie, and the file does not reference it directly.
- The file also references the base notifications contract (`NotificationAudience`, `NotificationSeverity`, and `Notification` as the `x-extends` target) and a shared contracts root (the `Id` schema) by relative path. Neither is one of this file's graph neighbors.

## Notes
- The variants are listed in `x-extends` and defined under `components.schemas`, so adding a new notice means editing both places.
- `StockAlert` reuses `CartLineRemovedParams` rather than having its own params schema.
- The header points to `docs/build/contract-fragmentation.md#extending-another-modules-contract` for details; that path is not a file in this repository.
