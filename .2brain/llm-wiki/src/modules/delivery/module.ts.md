---
source: src/modules/delivery/module.ts
source_sha256: 8226caee313351613c860c1ad853eca6409186a1363b022315b87214b329a054
context_sha256: 4197af9d3f023fdc25b36c37f0b2c63ec09935c04c85c9ba570db876437d7110
generated_at: 2026-12-14T12:30:48.439282+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/module.ts

## Purpose
Manifest entry for the `delivery` module (shipping rates, fulfillment orders, shipments). It declares the module's routes, jobs, config slice, public webhook events, personal-data export sections, re-encryption hook, domain-event subscriptions, and locale/template directories. It is the default export, typed `satisfies AppModule`.

## Key elements
- **`shipmentData(payload)`**: builds the common webhook body for every `shipment.*` event: `orderId`, `shipmentId`, `fulfillmentOrderId`, and `lines` reduced to `productId` and `quantity`.
- **`publicEvents`**: maps domain events to webhook projections via `PublicEventTarget`.
  - `SHIPMENT_SHIPPED` becomes `shipment.shipped`.
  - `SHIPMENT_DELIVERED` becomes `shipment.delivered`.
  - `SHIPMENT_LOST` becomes `shipment.lost`. It adds only the `reason` code and leaves out the free-text note staff wrote for the buyer.
- **Default export (`AppModule`)**:
  - `name: 'delivery'`.
  - `mounts`: `router` at `/delivery` and `orderRouter` at `/orders`. The second mount serves `POST /orders/{id}/process`.
  - `languageNeutralReads: ['/delivery/methods']`.
  - `jobs`: `deliveryJobs`.
  - `config`: `[deliveryConfig.slice]`.
  - `reencrypt`: `deliveryService.reencryptShipments`, because the shipments' destination copies are PII-encrypted.
  - `personalData`: two export sections, `shipments` and `fulfillmentOrders`. Each calls `orderService.ownOrderIds(userId)`, then `deliveryService.findShipmentsForOrders` or `findFulfillmentOrdersForOrders`, then maps the results through `presentExportShipment` or `presentExportFulfillmentOrder`.
  - `subscribe()`: registers the event handlers listed below.
  - `locales` and `templates`: the `locales` and `templates` directories next to the file.

### Subscriptions
| Event | Handler |
|---|---|
| `ORDER_STATUS_CHANGED` | `ensureFulfillmentOrders(orderId)` only when `to === OrderStatus.paid` |
| `ORDER_CANCELED` | `cancelAllForOrder` |
| `ORDER_REDACTED` | `scrubDestinations` |
| `ORDER_STATUS_OVERRIDDEN` | `syncWithOverride(orderId, to, new Date(at))` |
| `PREORDER_ALLOCATED` | `releaseAllocated(orderId, productId, waiting)` |
| `SHIPMENT_SHIPPED`, `SHIPMENT_DELIVERED`, `SHIPMENT_LOST`, `FULFILLMENT_ORDER_DELAYED`, `FULFILLMENT_ORDER_HOLD_NOTICED` | `mailShipped`, `mailDelivered`, `mailLost`, `mailDelayed`, `mailHoldNoticed` (this module's own mails) |
| `PRODUCT_RELEASE_DATE_CHANGED` | `onDateChanged(productId, 'preorder')` |
| `PRODUCT_RESTOCK_DATE_CHANGED` | `onDateChanged(productId, 'backorder')` |

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` and `PublicEventTarget` types. `webhooks` reads `publicEvents` through the registry's `resolvePublicEvents`, so it never imports this module by name.
- **`src/kernel/events.ts`**: `onDomainEvent` and `DomainEventMap` are used for subscriptions and for typing the webhook projections.
- **`src/modules/delivery/routes.ts`, `src/modules/delivery/order-routes.ts`**: the routers mounted at `/delivery` and `/orders`.
- **`src/modules/delivery/config.ts`**: provides `deliveryConfig`, whose `slice` is registered under `config`.
- **`src/modules/delivery/events.ts`**: provides the `FULFILLMENT_ORDER_*`, `SHIPMENT_*` constants and `ShipmentEventPayload`.
- **`src/modules/delivery/jobs.ts`**: provides `deliveryJobs`.
- **`src/modules/delivery/services/index.ts`**: `deliveryService` implements every handler, finder, and the re-encryption hook.
- **`src/modules/delivery/presenter.ts`**: shapes the data-export output.
- **`@modules/orders`**: supplies `orderService` and the `ORDER_*` events. The module docblock says delivery depends on orders.
- **`@modules/inventory`**: supplies `PREORDER_ALLOCATED`.
- **`@modules/products`**: supplies the release-date and restock-date change events.
- **`@types`**: supplies `OrderStatus`.
- **Integration tests**: `backorder`, `destination`, `lost-parcel`, and `override-sync` exercise this wiring.

## Notes
- `./events` is imported directly, not through the module's own barrel, per CLAUDE.md's module-barrel rule.
- The three `orders` events it listens to arrive through the outbox. The docblock says a failed handler is logged by `emitDomainEvent` and retried. A lost `paid` is recovered by `start`, a preorder allocation, or an operator reviving the dead event.
- The docblock says shipment events fire once per shipment. An order shipped in two goes announces twice.
- Rates live in `./domain` as pure functions so the cart's checkout can price a method without this module's HTTP surface.
- The docblock mentions `ORDER_STATUS_OVERRIDDEN` as `status_overridden`, and the inventory event as `backorder_allocated`. The code uses `PREORDER_ALLOCATED`.
