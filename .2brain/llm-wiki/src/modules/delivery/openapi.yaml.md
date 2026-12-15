---
source: src/modules/delivery/openapi.yaml
source_sha256: cd1d80f5ef00d30c45f8dca14b7505a3c9ff7e534b962fd3c2e1ab14cfe17d83
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T12:31:12.590297+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0) for the `delivery` module. It describes the module's HTTP operations, error codes and account-export sections for fulfilling an order: the fulfillment orders an order splits into, and the shipments that leave. Everything is filed under a single tag, `Delivery` (family "After the sale").

## Key elements
- **`tags`**: declares `Delivery`.
- **`x-error-codes`**: the module's named error codes with HTTP status and description. All are 409 except `DELIVERY_LINES_INVALID` (422).
  - Shipping and fulfilling: `DELIVERY_NOT_SHIPPABLE`, `DELIVERY_NOT_PHYSICAL`, `DELIVERY_NOT_DIGITAL`.
  - Hold and release: `DELIVERY_NOT_HOLDABLE`, `DELIVERY_NOT_RELEASABLE`.
  - Delivery, loss and reopening: `DELIVERY_NOT_DELIVERABLE`, `DELIVERY_NOT_LOSABLE`, `DELIVERY_NOT_REOPENABLE`, `DELIVERY_LOST_SUPERSEDED`.
  - Order state: `ORDER_NOT_PAID`, `ORDER_NOT_PROCESSING`.
- **`x-personal-data`**: adds `shipments` (array of `ExportShipment`) and `fulfillmentOrders` (array of `ExportFulfillmentOrder`) to the `POST /account/export` response. The bundler merges them into `AccountExportResponse`.
- **Paths visible in this part of the file**:
  - `GET /delivery/methods` (`listShippingMethods`): public catalogue of shipping methods, unfiltered and unpaged. It is not a quote. Pricing and weight-fit are checked server-side at `PUT /cart/shipping-method` and at checkout. Marked `x-cache: "max-age: 60"`.
  - `GET /orders/{id}/fulfillment-orders` (`listOrderFulfillmentOrders`): the fulfillment orders of an order, each with per-caller `actions`. An unpaid order returns `items: []`, not a 404. Scope `read:Order`.
  - `GET /orders/{id}/shipments` (`listOrderShipments`): shipments of an order, oldest first, with tracking code and delivered date. Scope `read:Order`.
  - `POST /orders/{id}/process` (`processOrder`): moves an order `paid → processing`. Scope `start:Shipment`. It can return `ORDER_NOT_PAID` (409) and responds with the `Order` schema.
  - `GET /delivery/fulfillment-orders` (`listPreorderFulfillmentOrders`): the admin preorder board. It is paged. Filters are `cause`, `state`, `productId`, `late` and `dueWithin`. Scope `read:Order`.
- **Schemas** referenced under `#/components/schemas`: `ShippingMethodsResponse`, `OrderFulfillmentOrdersResponse`, `OrderShipmentsResponse`, `PreorderFulfillmentState`, `ExportShipment`, `ExportFulfillmentOrder`.

## Relationships
- The dependency graph lists no neighbors for this file, so there are no tracked interactions with other files.
- A bundler consumes the custom `x-` extensions. It merges `x-personal-data` into the account export, and for `x-versioned: [post]` it adds `ETag` and `Content-Location` to the 2xx answers.

## Notes
- The file contains `$ref`s to a shared root contract (parameters `IdPathParam`, `PageParam`, `PageSizeParam`, the `Id` schema, and the `Unauthorized`, `Forbidden`, `NotFound` and `Conflict` responses) and to an `Order` schema in the orders module's contract. These are references in the YAML, not graph neighbors.
- Visibility follows the order's scope. A buyer reads their own orders, and staff with `display:Order` read any. Someone else's order is a 404.
- Hold details are split by audience. Buyers see `holdNotice`, and staff see `holdMessage`. `holdReason` and `holdNote` are staff-only.
- Operation-level `x-error-codes` map an HTTP status to the named codes it can carry, for example `'409': [ORDER_NOT_PAID]`.
- The `dueWithin` query parameter is declared as `type: int`. That isn't a valid OpenAPI/JSON Schema type (`integer` is).
