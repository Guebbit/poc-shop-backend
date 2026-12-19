---
source: src/modules/shop-tasks/asyncapi.notifications.yaml
generated_at: 2026-12-19T12:08:47.583688+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/asyncapi.notifications.yaml

## Purpose
An AsyncAPI **fragment** (not a standalone document) that adds the shop-only notification payloads to the `notifications` stream. It covers buyer messages and staff work notices that only a shop sends. It mirrors the variants of the module's `openapi.notifications.yaml`. The bundler merges it in only while the `shop-tasks` module exists. If the module is deleted, the stream's union falls back to the five notices every project has.

## Key elements
- **`x-extends.NotificationPayload`** appends 21 payload schemas to the base `NotificationPayload` union. They fall into three groups:
  - Staff-only notices: purchase hold placed, return requested, outcome unknown, transfers due, preorders late, delivery holds open, returns awaiting goods, returns proof-goods late, returns undecided, low stock, unshipped, awaiting tracking, undelivered, stale refunds.
  - Fulfillment and shipment notices: fulfillment held, fulfillment delayed, shipment lost, stock alert.
  - Cart and wishlist notices: cart line removed, wishlist item removed, cart merge refused.
- **`Notification*Payload` schemas** are the union members. Each is a closed object (`additionalProperties: false`) with these fields:
  - Required: `id`, `audience` (`own` or `staff`), `code`, `params`, `severity` (`info`, `success`, `warning` or `error`), `createdAt`.
  - Optional: `readAt`.
  - `code` is a single-value enum. Examples are `shop-tasks.staff.purchase-hold-placed`, `shop-tasks.fulfillment-held`, `shop-tasks.shipment-lost` and `shop-tasks.stock-alert`.
  - `params` is a `$ref` to a params schema.
- **`*ParamsPayload` schemas** define each notice's `params`. The visible ones are:
  - `CartLineRemovedParamsPayload`: `productId` and a locale-to-title map `titles`.
  - `CartMergeRefusedLinePayload` and `CartMergeRefusedParamsPayload`: a `lines` array, where each line has `productId`, `requested` (an integer, minimum 1) and `titles`.
  - `FulfillmentDelayedParamsPayload`: order and fulfillment-order ids, `titles`, `agreedAt` and an optional `expectedAt`.
  - `FulfillmentHeldParamsPayload`: a `notice` enum (`check_address` or `delayed`) and an optional `message` of at most 500 characters.
  - `ShipmentLostParamsPayload`: a `reason` enum (`lost` or `damaged`), an optional `message`, `owed` and `expectedAt`.
  - `PurchaseHoldPlacedParamsPayload`: `userId` and `until` (date-time).

## Relationships
- `src/modules/notifications/openapi.yaml` is the listed graph neighbor. This file's header says it mirrors the variants of the module's `openapi.notifications.yaml`, and the two are kept in step by the producer being typed against both. They are not linked by `$ref`.
- The file's header says the bundler merges it into the base `notifications` AsyncAPI section by way of `x-extends`.

## Notes
- Schemas are deliberately **repeated, not referenced** across files. An AsyncAPI document is validated and generated on its own.
- Order matters. Members are listed before the union that names them, because the generated Zod schemas are `const`s.
- `StockAlert` reuses `CartLineRemovedParamsPayload` for its `params`.
