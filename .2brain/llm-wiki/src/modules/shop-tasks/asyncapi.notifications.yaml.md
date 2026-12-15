---
source: src/modules/shop-tasks/asyncapi.notifications.yaml
source_sha256: 8d64005491efcf270f7987b4263b574d2d12be00abc4e65d92f5db70f35a2693
context_sha256: 127167bfe627f158d2bb3f2f905e90162ad3e77c7777e1e7bdb759d9c3039d56
generated_at: 2026-12-14T14:08:39.937922+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/asyncapi.notifications.yaml

## Purpose
An AsyncAPI **fragment** that defines the payloads of the buyer messages and staff work notices that only a shop sends on the `notifications` stream. It mirrors `./openapi.notifications.yaml` variant for variant. It is merged into the bundled `notifications` section only while the shop-tasks module exists. If the module is deleted, the stream's union falls back to the five notices every project has.

## Key elements
- **`x-extends.NotificationPayload`**: appends 21 shop-specific payload schemas to the `NotificationPayload` union. The bundler handles this (`scripts/contracts/asyncapi-section-fragments.ts`). Examples:
  - Buyer-facing: `NotificationFulfillmentHeldPayload`, `NotificationShipmentLostPayload`, `NotificationStockAlertPayload`, `NotificationFulfillmentDelayedPayload`, `NotificationCartLineRemovedPayload`, `NotificationWishlistItemRemovedPayload`, `NotificationCartMergeRefusedPayload`.
  - Staff-facing: `NotificationStaffPurchaseHoldPlacedPayload`, `NotificationStaffReturnRequestedPayload`, `NotificationStaffOutcomeUnknownPayload`, `NotificationStaffTransfersDuePayload`, `NotificationStaffLowStockPayload`, `NotificationStaffUnshippedPayload`, `NotificationStaffStaleRefundsPayload`, and others.
- **Params payload schemas** (`components.schemas`), one per notice type:
  - `CartLineRemovedParamsPayload`: `productId` and a `titles` map of locale to name.
  - `CartMergeRefusedLinePayload` and `CartMergeRefusedParamsPayload`: the refused lines, each with `productId`, `requested` (integer, at least 1) and `titles`.
  - `FulfillmentDelayedParamsPayload`: order and fulfillment ids, `titles`, `agreedAt` and an optional `expectedAt`.
  - `FulfillmentHeldParamsPayload`: a `notice` enum (`check_address` or `delayed`) and an optional `message` (max 500 characters).
  - `ShipmentLostParamsPayload`: a `reason` enum (`lost` or `damaged`), plus optional `message`, `owed` and `expectedAt`.
  - `PurchaseHoldPlacedParamsPayload`: `userId` and `until` (a date-time).
- **`Notification*Payload` envelopes**: each is an object with a `code` enum holding a single value, such as `shop-tasks.fulfillment-held`, and a `params` `$ref` to its params schema. The visible envelopes all share the same fields:
  - Required: `id`, `audience` (`own` or `staff`), `code`, `params`, `severity` (`info`, `success`, `warning` or `error`) and `createdAt`.
  - Optional: `readAt`.
  - All set `additionalProperties: false`.

## Relationships
- **`src/modules/shop-tasks/openapi.notifications.yaml`**: the REST-side counterpart. This file repeats its variants rather than referencing it, because an AsyncAPI document is validated and generated on its own. The two are kept consistent by the producer being typed against both.

## Notes
- This is not a standalone document. It needs the bundler to merge it, and it relies on `x-extends`.
- Schema order matters. Members and params are listed before the union that names them, because the generated Zod schemas are `const`s.
- `NotificationStockAlertPayload` references `CartLineRemovedParamsPayload` as its `params`.
- When you add or change a variant, change it in both this file and `openapi.notifications.yaml`.
