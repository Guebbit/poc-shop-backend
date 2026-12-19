---
source: src/modules/delivery/openapi.yaml
source_sha256: cd1d80f5ef00d30c45f8dca14b7505a3c9ff7e534b962fd3c2e1ab14cfe17d83
context_sha256: c91b79fa974ef1777dfd66de4a2dd0c67ff406e9c0fb8c043deeb6d5c85c761e
generated_at: 2026-12-19T11:29:01.232138+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (`delivery — module contract`, version `0.1.0`) for the delivery module. It describes how an order's goods are fulfilled: fulfillment orders (groups of lines that leave together) and the shipments that leave. It also declares the module's error codes and its contribution to the account data export.

## Key elements
- **`tags`**: one tag, `Delivery` (family "After the sale"), which all of the module's operations use.
- **`x-error-codes`**: a map of named errors, each with an HTTP status and a description. The 409 codes cover the delivery state rules, such as `DELIVERY_NOT_SHIPPABLE`, `DELIVERY_NOT_PHYSICAL`, `DELIVERY_NOT_DIGITAL`, `DELIVERY_NOT_HOLDABLE`, `DELIVERY_NOT_RELEASABLE`, `DELIVERY_NOT_DELIVERABLE`, `DELIVERY_NOT_LOSABLE`, `DELIVERY_NOT_REOPENABLE` and `DELIVERY_LOST_SUPERSEDED`. `DELIVERY_LINES_INVALID` is a 422. `ORDER_NOT_PAID` and `ORDER_NOT_PROCESSING` are 409s tied to the order's state.
- **`x-personal-data`**: adds `shipments` (`ExportShipment[]`) and `fulfillmentOrders` (`ExportFulfillmentOrder[]`) to the `POST /account/export` response. The bundler merges them into `AccountExportResponse`.
- **`GET /delivery/methods`** (`listShippingMethods`): a public catalogue of shipping methods (no `security`), with `x-cache: "max-age: 60"`. It is not a quote. Pricing and the weight-fit check happen server-side at `PUT /cart/shipping-method` and at checkout.
- **`GET /orders/{id}/fulfillment-orders`** (`listOrderFulfillmentOrders`): the fulfillment orders of an order, unpaged, requiring `read:Order`. An unpaid order returns `items: []` rather than a 404. Hold details are role-filtered: buyers see `holdNotice`, while `holdReason` and `holdNote` are staff-only.
- **`GET /orders/{id}/shipments`** (`listOrderShipments`): the shipments of an order, oldest first, unpaged, requiring `read:Order`. A buyer reads their own, and staff with `display:Order` read any. Someone else's order is a 404.
- **`POST /orders/{id}/process`** (`processOrder`): moves an order from `paid` to `processing`. It requires `start:Shipment`, which is narrower than `update:Order`. It returns the `Order` schema and uses `x-error-codes` `409: [ORDER_NOT_PAID]`. It is marked `x-versioned: [post]`.
- **`GET /delivery/fulfillment-orders`** (`listPreorderFulfillmentOrders`): the admin preorder board. It is paged and requires `read:Order`. Filters are `cause` (`preorder`, `backorder` or `any`), `state`, `productId`, `late` and `dueWithin`. Staff with `display:Order` see every row, and everyone else sees only their own orders' rows.
- **Schemas referenced**: `ShippingMethodsResponse`, `OrderFulfillmentOrdersResponse`, `OrderShipmentsResponse`, `PreorderFulfillmentState`, `ExportShipment` and `ExportFulfillmentOrder`. Their definitions are in `components/schemas`.

## Relationships
- **`src/modules/orders/authorization.yaml`**: the read scopes (`read:Order`, `display:Order`) and the `start:Shipment` permission used here are order-related permissions. The visible content doesn't show where they are defined.
- **`src/modules/delivery/module.yaml`** and **`src/modules/orders/asyncapi.domain-events.yaml`**: neither is referenced in the visible content, so no interaction is shown.

## Notes
- The file is a module fragment. The bundler adds `ETag` and `Content-Location` headers to the 2xx responses of operations listed in `x-versioned`. It also merges `x-personal-data` into the account export schema.
- The file also `$ref`s a shared root contract (path, paging and `Id` definitions, and the 401/403/404/409 responses) and the `Order` schema from the orders module's OpenAPI file.
- Removing the module removes its export sections.
- The shipment-cut endpoint is described as `POST /delivery/fulfillment-orders/{id}/shipments`. It is mentioned in the text, but its definition is not in the visible portion.
- The `dueWithin` query parameter is declared as `type: int`. That is not a valid OpenAPI/JSON Schema type (`integer` is).
