---
source: src/modules/orders/openapi.yaml
source_sha256: e883e88f6a1d18b8769f9ad392609cda8b08d9b8d34286daadf0b982d4117ec5
context_sha256: d572a3b5a6517e2605f548f6142f2f7c47f53e0bf9d47a89f7492c13c138b40f
generated_at: 2026-12-14T13:23:01.221089+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/openapi.yaml

## Purpose
This is the orders module's OpenAPI 3.1.0 contract (`orders — module contract`, version `0.1.0`). It declares the module's tag, error codes, account-export contributions and HTTP paths. A bundler merges it with the shared root contract, as the cross-file `$ref`s and the "Bundler:" comments show.

## Key elements
- **`tags`**: a single `Orders` tag, with `x-family: Buying`. Operations in this file file themselves under it.
- **`x-error-codes`**: the module's error-code catalogue, with an HTTP status and description for each code.
  - Stock and availability on admin-created orders: `ORDER_INSUFFICIENT_STOCK`, `ORDER_PRODUCT_UNAVAILABLE`, `ORDER_BUYER_UNAVAILABLE` (all 409).
  - Limits and validation: `ORDER_LINE_LIMIT_EXCEEDED`, `ORDER_EXPORT_TOO_LARGE`, `ORDER_SHIP_TO_COUNTRY_NOT_SUPPORTED` (all 422).
  - Lifecycle and deletion: `ORDER_NOT_CANCELABLE`, `ORDER_NOT_CANCELED`, `ORDER_HAS_MONEY_HISTORY`, `ORDER_NOT_DELETED`, `ORDER_INVOICED`.
  - Overrides and address locks: `ORDER_OVERRIDE_NOT_ALLOWED`, `ORDER_OVERRIDE_AWAITING_STOCK`, `ORDER_ADDRESS_LOCKED`, `ORDER_BILLING_LOCKED`.
  - Purchase holds: `ORDER_PURCHASE_HOLD_ALREADY_SET`, `ORDER_PURCHASE_HOLD_NOT_SET`.
- **`x-personal-data`**: this module's section of the `POST /account/export` response.
  - `orders` is an array of `ExportOrder`.
  - `orderTimeline` is an array of `OrderTimelineExportEntry`.
  - `purchaseHold` is a `PurchaseHoldStanding`.
- **`paths./orders`**:
  - `x-versioned: [post]` asks the bundler to add `ETag` and `Content-Location` to the 2xx responses.
  - The `get` operation (`listOrders`) returns a paginated list with `x-cache: private-no-cache`. It supports sorting (`OrderSort`) and filters:
    - ids and people: id, `userId`, `productId`, `email`, order number
    - state: `status`, `fulfillmentStatus`, `paymentMethod`, `paymentStatus`, `returnStatus`
    - soft-deletion: `deleted`
    - dates: `createdFrom`/`createdTo`, `paidFrom`/`paidTo`
  - The `post` operation (`createOrder`) creates an order directly from the payload. It needs `create:Order`, takes an idempotency-key header and returns `201` with a `Location` header and an `Order`. Its per-operation `x-error-codes` list 409 and 422 codes.
- Further paths and `components` (schemas such as `Order`, `OrdersResponse`, `CreateOrderRequest` and the module's parameters) are referenced but not visible in the part of the file shown here.

## Relationships
- `src/modules/orders/openapi.root.yaml`: this file is a sibling contract in the same module directory. The excerpt doesn't show how the two are connected.
- Shared root contract: the file's `$ref`s point at a shared `openapi.root.yaml` under `shared/contracts`. It supplies the common parameters (`PageParam`, `PageSizeParam`, `IdParam`, `IdempotencyKeyHeader`), schemas (`Email`, `DeletedFilter`), responses (`Unauthorized`, `ValidationError`) and the `Location` header.
- `src/modules/payments/module.ts` and `src/modules/returns/module.ts`: nothing in the visible content shows how these interact with this file. The `paymentMethod`, `paymentStatus` and `returnStatus` filters touch their domains.

## Notes
- Error codes are declared once at the top. Each operation then lists the codes it can return per HTTP status in its own `x-error-codes`. That list also draws on shared codes such as `IDEMPOTENCY_IN_FLIGHT` and `IDEMPOTENCY_KEY_MISMATCH`.
- The `createOrder` body is capped by the schema at 1000 lines of at most 999999 units each. A deployment can lower the limits with `NODE_ADMIN_ORDER_MAX_LINES` and `NODE_ADMIN_ORDER_MAX_LINE_QUANTITY`, and a body over them gets `422 ORDER_LINE_LIMIT_EXCEEDED`.
- Staff can sell hidden or off-sale products by hand. Only soft-deleted products are refused, with `409 ORDER_PRODUCT_UNAVAILABLE`. A product the caller can't read answers `404`.
- Omitting `userId` on create makes a walk-in order. It has no account owner, the receipt goes to `email`, and it follows the retention clock from creation.
- `listOrders` is scoped by permission: `read:Order` alone sees only the caller's own orders and ignores `userId`, while `display:Order` sees all orders and may filter by `userId`.
- The `deleted` filter's `only` value returns an empty page for callers who can't see deleted rows.
- The `orderTimeline` export includes staff reasons but shows an `actor` only when it is the account itself. Which staff member wrote a row stays in the audit log. The `purchaseHold` export likewise omits who placed the hold.
- The export section lives in this module's contract, so removing the module removes it.
