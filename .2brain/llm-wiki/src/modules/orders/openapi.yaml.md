---
source: src/modules/orders/openapi.yaml
generated_at: 2026-12-19T11:43:34.804494+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/openapi.yaml

## Purpose
This is the OpenAPI 3.1.0 contract for the orders module (version `0.1.0`). It declares the module's tag, its domain error codes, its contribution to the account data export, and its HTTP paths and schemas. Other contract files in the same module (see Relationships) split off related parts.

## Key elements
- **`tags`**: a single `Orders` tag (family `Buying`) that the module's operations use.
- **`x-error-codes`**: a catalogue of `ORDER_*` codes, each with an HTTP status and a description. They cover these areas:
  - Stock, tax-rate, product and buyer availability on admin-created orders (`ORDER_INSUFFICIENT_STOCK`, `ORDER_TAX_RATE_MISSING`, `ORDER_PRODUCT_UNAVAILABLE`, `ORDER_BUYER_UNAVAILABLE`).
  - Limits: `ORDER_EXPORT_TOO_LARGE` and `ORDER_LINE_LIMIT_EXCEEDED`, both 422.
  - Cancel and delete rules: `ORDER_NOT_CANCELABLE`, `ORDER_NOT_CANCELED`, `ORDER_HAS_MONEY_HISTORY`, `ORDER_NOT_DELETED`.
  - Invoicing and status override: `ORDER_INVOICED`, `ORDER_OVERRIDE_NOT_ALLOWED`, `ORDER_OVERRIDE_AWAITING_STOCK`.
  - Address correction: `ORDER_ADDRESS_LOCKED`, `ORDER_BILLING_LOCKED`, `ORDER_SHIP_TO_COUNTRY_NOT_SUPPORTED`.
  - Purchase holds: `ORDER_PURCHASE_HOLD_ALREADY_SET`, `ORDER_PURCHASE_HOLD_NOT_SET`.
- **`x-personal-data`**: the module's section of the `POST /account/export` response. The bundler adds it to `AccountExportResponse`.
  - `orders`: an array of `ExportOrder`.
  - `orderTimeline`: an array of `OrderTimelineExportEntry`. It holds the whole timeline, staff reasons included. An `actor` appears only when it is the account itself.
  - `purchaseHold`: a `PurchaseHoldStanding`.
- **`/orders`**:
  - `GET listOrders` (`bearerAuth`, `x-cache: private-no-cache`):
    - It returns a paginated page of orders.
    - A caller with only `read:Order` sees their own orders, and the `userId` filter is ignored for them. `display:Order` reads all orders.
    - Query filters: `sort` (JSON:API style, e.g. `-price,title`), id, `userId`, `productId`, `email`, order number, `status`, `fulfillmentStatus` (including the filter-only `awaiting_shipment`), `paymentMethod`, `deleted` (`exclude`, `only` or `include`), `createdFrom`/`createdTo`, `paidFrom`/`paidTo`, `paymentStatus` and `returnStatus`.
  - `POST createOrder` (`create:Order`):
    - It creates an order for the account in `userId`. Without `userId` it makes a walk-in order, and the receipt goes to `email`.
    - Staff may sell hidden or off-sale products. Only soft-deleted products are refused.
    - It takes an `Idempotency-Key` header.
    - Per-operation `x-error-codes` map 409 and 422 to specific codes.
    - The schema caps a body at 1000 lines of at most 999999 units. A deployment may set lower limits with `NODE_ADMIN_ORDER_MAX_LINES` and `NODE_ADMIN_ORDER_MAX_LINE_QUANTITY`.
- **`x-versioned: [post]`** on `/orders`: a bundler hint that adds `ETag` and `Content-Location` to the 2xx answers.

## Relationships
- It references shared building blocks in `../../../shared/contracts/openapi.root.yaml`, a shared contract file outside this module: the `PageParam`, `PageSizeParam`, `IdParam` and `IdempotencyKeyHeader` parameters, the `Email` and `DeletedFilter` schemas, and the `Unauthorized` and `ValidationError` responses.
- It uses local `#/components/...` schemas and parameters, such as `OrderSort`, `OrderStatus`, `OrdersResponse` and `CreateOrderRequest`.
- The module-level neighbors `src/modules/orders/openapi.root.yaml` and `src/modules/orders/openapi.audit-logs.yaml` sit alongside this file. Nothing in the visible portion references them directly.

## Notes
- `x-error-codes` is used at two levels: a module-wide catalogue with status and description, and per-operation lists keyed by status code. The per-operation lists also name shared codes such as `IDEMPOTENCY_IN_FLIGHT` and `IDEMPOTENCY_KEY_MISMATCH`.
- `ORDER_INSUFFICIENT_STOCK` returns its short lines in the same shape as `CART_INSUFFICIENT_STOCK`.
- `x-personal-data` is bundled into the account export. Removing the module removes the section.
- Which staff member wrote a timeline row stays in the audit log. The export omits it.
