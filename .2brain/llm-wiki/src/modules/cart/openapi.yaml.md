---
source: src/modules/cart/openapi.yaml
source_sha256: 2c196421f80662be8cd5163b661ee6c9712e4a25b1d5a126a6751816507aae46
context_sha256: 8ff25ac9208ded63cf97d060e7d08e0eab4b5cacd5540da7ad5ddb2aca2e8ed8
generated_at: 2026-12-14T12:19:29.181789+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the cart module (`cart — module contract`, version `0.1.0`). It describes the signed-in user's cart and the operations that turn it into an order. It also declares the module's error codes and its section of the account data export.

## Key elements
- **`tags`**: one tag, `Cart` (family `Buying`), which the module's operations file themselves under.
- **`x-error-codes`**: the module's error catalogue, each entry with an HTTP status and a description. Examples:
  - Cart state: `CART_EMPTY`, `CART_CHANGED`, `CART_LINE_LIMIT_REACHED`, `CART_QUANTITY_LIMIT`, `CART_INSUFFICIENT_STOCK`, `CART_PRODUCT_UNAVAILABLE`.
  - Checkout: `CART_TOTAL_CHANGED`, `CART_OPEN_ORDER_LIMIT_REACHED`, `CART_PURCHASE_HOLD`, `CART_PAYMENT_METHOD_NOT_AVAILABLE`, `EMAIL_NOT_VERIFIED`.
  - Address: `CART_ADDRESS_*`, `CART_BILLING_ADDRESS_REQUIRED`, `CART_SHIP_TO_COUNTRY_NOT_SUPPORTED`.
  - Shipping: `CART_SHIPPING_METHOD_*`, `CART_SHIPPING_NOT_APPLICABLE`.
  - Reorder: `REORDER_UNAVAILABLE`.
- **`x-personal-data.cart`**: an array of `CartItem`. The bundler adds it to `AccountExportResponse` for `POST /account/export`.
- **Paths** visible in this portion of the file (all use `bearerAuth`):
  - `GET /cart` (`getCart`) returns the whole cart as `CartResponse`. It is never paginated.
  - `POST /cart/items` (`addCartItem`) adds a product, or grows an existing line by `quantity`. It takes an `Idempotency-Key` header. It always returns 200 with the whole cart. A quantity above what can be bought is clamped, with `warnings` in the response.
  - `DELETE /cart/items` (`clearCart`) is bodyless, empties the cart and returns the empty cart.
  - `PATCH /cart/items/{productId}` (`updateCartItemByProductId`) sets, rather than increments, a line's quantity. It accepts `application/json` and `application/merge-patch+json`, and returns the updated cart.
- **Schemas** referenced from `#/components/schemas`: `CartResponse`, `AddCartItemRequest`, `UpdateCartItemByProductIdRequest`, `CartItem`.

## Relationships
- `shared/contracts/openapi.root.yaml`: supplies the shared pieces this file references through relative `$ref`s. These are the `Unauthorized`, `Forbidden`, `NotFound`, `Conflict` and `ValidationError` responses, plus the `IdempotencyKeyHeader` and `ProductIdPathParam` parameters.
- `src/modules/cart/authorization.yaml`, `src/modules/cart/module.yaml` and `src/modules/cart/rate-limits.ts`: sibling files of the same module. Nothing in the visible content references them directly.

## Notes
- Per-operation `x-error-codes` lists the codes an operation can return, keyed by HTTP status. They refer to entries in the module-level catalogue. Shared codes such as `IDEMPOTENCY_IN_FLIGHT` and `IDEMPOTENCY_KEY_MISMATCH` are not defined here.
- The per-line cap and the cart line limit come from config. `NODE_CART_MAX_LINES` defaults to 100. `NODE_MAX_OPEN_UNPAID_ORDERS_PER_ACCOUNT` bounds unpaid orders.
- Adding is intentionally separate from setting. `POST` grows a line, and a retry with the same `Idempotency-Key` returns the first answer. `PATCH` sets the quantity and never creates a line. A product with no line gets 404 `cart.item-not-found`.
- The stock check at add time is advisory. A cart reserves nothing, and checkout is the real gate.
- `DELETE` deliberately refuses any request body (415), so a body can't turn a single-line delete into a clear.
