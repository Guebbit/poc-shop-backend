---
source: src/modules/delivery/controllers/get-order-fulfillment-lists.ts
source_sha256: 2235240e824054808ae063e8f0f2a652cdca911e380f2e59446a116062740520
context_sha256: 2c5c11be8250ae591eb86402d3db80545fe7bd5495405ab42b5e27a1ba3a40e0
generated_at: 2026-12-15T06:12:32.843977+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/controllers/get-order-fulfillment-lists.ts

## Purpose
Express controllers for two read-only endpoints on an order: `GET /orders/:id/fulfillment-orders` (the plan) and `GET /orders/:id/shipments` (what has left). The order page's shipping panel reads both once the order is paid. Per the module doc, both lists are empty before payment, and neither is paginated because an order holds only a handful of items.

## Key elements
- `getOrderFulfillmentOrders(request, response)` handles the fulfillment-orders endpoint. It responds with `{ items: FulfillmentOrder[] }`.
- `getOrderShipments(request, response)` handles the shipments endpoint. It responds with `{ items: Shipment[] }`.

Both handlers follow the same flow:
1. Validate `:id` with `requireId`, using the not-found key `delivery.order-not-found`. If validation fails, they return a resolved promise and stop.
2. Call `deliveryService.listFulfillmentOrdersForOrder` or `deliveryService.listShipmentsForOrder`, passing the id and `request.authContext`.
3. If `refused(response, result)` reports a refusal, return without sending a success response.
4. Otherwise send `successResponse` with `result.data` wrapped as `items`.
5. Route any rejection through `catchAs(response, '<handlerName>')`.

## Relationships
- `src/infrastructure/http/ids.ts`: `requireId` parses and validates the route id and writes the not-found response itself on failure.
- `src/infrastructure/http/controller.ts`: `refused` handles refused service results, and `catchAs` handles errors.
- `src/infrastructure/http/response.ts`: `successResponse` writes the success payload.
- `src/modules/delivery/services/index.ts`: supplies `deliveryService`, which does the actual listing and authorization-aware work.
- `src/types/index.ts`: supplies the `FulfillmentOrder` and `Shipment` types, which are imported through the `@types` alias.
- `src/modules/delivery/order-routes.ts`: the neighbor that would wire these handlers to routes. The route registration is not visible in this file.

## Notes
- The handlers return Promises and use `.then`/`.catch` chains instead of `async`/`await`.
- `request.authContext` is read from the request and is not declared in this file, so it must be populated by upstream middleware.
