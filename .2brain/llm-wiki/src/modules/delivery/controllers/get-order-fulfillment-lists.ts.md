---
source: src/modules/delivery/controllers/get-order-fulfillment-lists.ts
generated_at: 2026-12-14T12:28:57.736469+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/controllers/get-order-fulfillment-lists.ts

## Purpose
Express controllers for two read-only endpoints on an order: `GET /orders/:id/fulfillment-orders` (the plan) and `GET /orders/:id/shipments` (what actually left). The order page's shipping panel reads both once the order is paid. Per the module doc, both lists are empty before payment and are unpaged, since an order holds only a handful.

## Key elements
- `getOrderFulfillmentOrders(request, response)`: validates the `:id` param, calls `deliveryService.listFulfillmentOrdersForOrder(id, request.authContext)`, and responds with `{ items: FulfillmentOrder[] }`.
- `getOrderShipments(request, response)`: the same flow, using `deliveryService.listShipmentsForOrder(id, request.authContext)` and responding with `{ items: Shipment[] }`.

Both handlers follow this sequence:
1. `requireId` with `notFound: 'delivery.order-not-found'`. If it returns a falsy id, the handler returns a resolved promise and stops.
2. Call the service.
3. `refused(response, result)` short-circuits when the service result was refused.
4. Otherwise `successResponse` sends `result.data` wrapped in `{ items }`.
5. Any rejection goes to `catchAs(response, '<handlerName>')`.

## Relationships
- `src/infrastructure/http/ids.ts`: `requireId` parses and validates the route id, passing `notFound: 'delivery.order-not-found'` as the not-found option.
- `src/infrastructure/http/controller.ts`: `refused` handles refused service results, and `catchAs` handles thrown errors. Each handler passes its own name to `catchAs`.
- `src/infrastructure/http/response.ts`: `successResponse` formats the success payload.
- `src/modules/delivery/services/index.ts`: supplies `deliveryService`, which holds the business logic and returns a result object with `data`.
- `src/types/index.ts`: provides the `FulfillmentOrder` and `Shipment` types used to type the responses.
- `src/modules/delivery/order-routes.ts`: presumably wires these handlers to their routes. The routing itself isn't visible in this file.

## Notes
- Authorization is not handled here. `request.authContext` is passed to the service, which decides access.
- Handlers return a Promise, not `void`, and are not `async`. They use `.then`/`.catch` chains.
