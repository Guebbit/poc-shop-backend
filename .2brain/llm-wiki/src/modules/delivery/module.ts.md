---
source: src/modules/delivery/module.ts
generated_at: 2026-12-19T11:28:34.607502+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/module.ts

## Purpose
Manifest entry for the `delivery` module (shipping rates, fulfillment orders, shipments). It default-exports an `AppModule` that declares the module's routes, jobs, config, webhook events, personal-data export sections, re-encryption hook, event subscriptions, locales and templates, so the kernel registry can wire it up without importing it by name.

## Key elements
- **Default export (`satisfies AppModule`)**: the manifest, with `name: 'delivery'`.
  - `mounts`: `router` at `/delivery`, and `orderRouter` at `/orders` (for `POST /orders/{id}/process`).
  - `languageNeutralReads: ['/delivery/methods']`.
  - `jobs: deliveryJobs`.
  - `config: [deliveryConfig.slice]`.
  - `reencrypt: deliveryService.reencryptShipments`, because the shipments' destination copies are PII-encrypted.
  - `locales` and `templates`: the `locales` and `templates` directories next to the file.
- **`shipmentData(payload)`**: builds the shared webhook data (`orderId`, `shipmentId`, `fulfillmentOrderId`, and `lines` reduced to `productId` and `quantity`).
- **`publicEvents`**: maps `SHIPMENT_SHIPPED`, `SHIPMENT_DELIVERED` and `SHIPMENT_LOST` to the public events `shipment.shipped`, `shipment.delivered` and `shipment.lost`. The lost event adds only the `reason` code. The free-text note staff wrote for the buyer is left out.
- **`personalData`**: two export sections, `shipments` and `fulfillmentOrders`. Each looks up the subject's own order ids through the `orders` module, then calls the matching `deliveryService.find…ForOrders`, then the presenter.
- **`subscribe()`**: registers the `onDomainEvent` handlers listed below.

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` and `PublicEventTarget` types. The `publicEvents` map is consumed through it, so `webhooks` doesn't import this module directly.
- **`src/kernel/events.ts`**: provides `onDomainEvent` and `DomainEventMap` for typing the webhook projections.
- **`src/modules/delivery/events.ts`**: source of the `SHIPMENT_*`, `FULFILLMENT_ORDER_DELAYED` and `FULFILLMENT_ORDER_HOLD_NOTICED` constants and `ShipmentEventPayload`. It is imported directly, not through the module barrel.
- **`routes.ts`, `order-routes.ts`, `config.ts`, `jobs.ts`, `presenter.ts`, `services/index.ts`** (all in `src/modules/delivery/`): supply the routers, config slice, jobs, export presenters and `deliveryService` that the manifest wires in.
- **`src/modules/cart/module.ts`**: the header comment says the cart's checkout prices methods using the pure rate functions in `./domain`, so it doesn't need this module's HTTP surface. This file doesn't reference the cart.
- **Integration tests** (backorder, destination, lost-parcel, override-sync): cover behavior wired up here. `module.yaml` is a neighbor, but this file doesn't use it.
- **Other modules**: the file also imports `orderService` and the `ORDER_*` events from `@modules/orders`, `PREORDER_ALLOCATED` from `@modules/inventory`, and the `PRODUCT_*_DATE_CHANGED` events from `@modules/products`. These aren't among the listed graph neighbors.

## Event handling (`subscribe`)
| Event | Handler |
|---|---|
| `ORDER_STATUS_CHANGED` with `to === paid` | `ensureFulfillmentOrders(orderId)` |
| `ORDER_CANCELED` | `cancelAllForOrder` |
| `ORDER_REDACTED` | `scrubDestinations` |
| `ORDER_STATUS_OVERRIDDEN` | `syncWithOverride(orderId, to, new Date(at))` |
| `PREORDER_ALLOCATED` | `releaseAllocated(orderId, productId, waiting)` |
| `SHIPMENT_SHIPPED`, `SHIPMENT_DELIVERED`, `SHIPMENT_LOST` | `mailShipped`, `mailDelivered`, `mailLost` |
| `FULFILLMENT_ORDER_DELAYED`, `FULFILLMENT_ORDER_HOLD_NOTICED` | `mailDelayed`, `mailHoldNoticed` |
| `PRODUCT_RELEASE_DATE_CHANGED` | `onDateChanged(productId, 'preorder')` |
| `PRODUCT_RESTOCK_DATE_CHANGED` | `onDateChanged(productId, 'backorder')` |

## Notes
- The file's header says the `orders` events arrive through the outbox. A failed handler is logged by `emitDomainEvent` and retried by the outbox.
- A lost `paid` event is recoverable. The missing fulfillment orders are recreated by `start`, by a preorder allocation, or when an operator revives the dead event.
- The handlers only react to facts that `orders` has already recorded. They don't request new facts.
- The header comment says the module depends on `orders` and reaches stock, mail and the buyer's language through `orders`' own doors.
- Shipments are announced one per shipment, so an order shipped in two goes sends two `shipment.shipped` webhooks.
- The header comment describes `ORDER_STATUS_CHANGED`, `ORDER_CANCELED` and `ORDER_STATUS_OVERRIDDEN` as `paid`, `canceled` and `status_overridden`. In code, "paid" is detected by checking `to === OrderStatus.paid` inside the status-changed handler.
