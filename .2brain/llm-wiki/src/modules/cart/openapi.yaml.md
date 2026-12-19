---
source: src/modules/cart/openapi.yaml
source_sha256: 8548efa99a0cc227625629ffb5feb310e040d3ecf938bbae92bd47150346477e
context_sha256: 23c5ce61a6e30422b432f1b3354949a33acdc136a4fcad075c40d3719efa89ab
generated_at: 2026-12-19T11:23:24.834291+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/openapi.yaml

## Purpose
This is the OpenAPI 3.1.0 contract for the `cart` module (version `0.1.0`). It defines the signed-in user's cart and the endpoints that read and change it. It also defines the module's error codes and its section of the account data export. Operations are filed under the `Cart` tag, which sits in the `Buying` family.

## Key elements
- **`tags`**: declares `Cart` (`x-family: Buying`), described as "The signed-in user's cart, and turning it into an order."
- **`x-error-codes`**: a module-level catalogue of error codes, each with an HTTP status and description. Examples:
  - Address and billing: `CART_ADDRESS_NOT_FOUND` (404), `CART_ADDRESS_REQUIRED` (422), `CART_BILLING_ADDRESS_REQUIRED` (422), `CART_ADDRESS_NOT_APPLICABLE` (409), `CART_SHIP_TO_COUNTRY_NOT_SUPPORTED` (422).
  - Shipping: `CART_SHIPPING_METHOD_NOT_FOUND` (404), `CART_SHIPPING_METHOD_REQUIRED` (422), `CART_SHIPPING_METHOD_WEIGHT` (409), `CART_SHIPPING_NOT_APPLICABLE` (409).
  - Cart state and stock: `CART_CHANGED`, `CART_EMPTY`, `CART_LINE_LIMIT_REACHED`, `CART_INSUFFICIENT_STOCK`, `CART_PRODUCT_UNAVAILABLE`, `CART_TOTAL_CHANGED`, `CART_TAX_RATE_MISSING` (all 409), plus `CART_QUANTITY_LIMIT` (422).
  - Checkout gating: `CART_OPEN_ORDER_LIMIT_REACHED`, `CART_PURCHASE_HOLD` and `CART_PAYMENT_METHOD_NOT_AVAILABLE` (all 409), and `EMAIL_NOT_VERIFIED` (403).
  - Reorder: `REORDER_UNAVAILABLE` (409).
- **`x-personal-data`**: adds a `cart` section (an array of `CartItem`) to the `POST /account/export` response (`AccountExportResponse`). The bundler adds it, so removing the module removes the section.
- **`GET /cart`** (`getCart`): returns the full cart with a computed summary as `CartResponse`. It is never paginated, because a cart holds at most `NODE_CART_MAX_LINES` lines (100 by default).
- **`POST /cart/items`** (`addCartItem`): adds a product, or grows an existing line by `quantity`.
  - It always answers 200 with the whole cart.
  - A quantity above what can be bought is clamped, and `warnings` says so.
  - It takes an `Idempotency-Key` header. A retry with the same key returns the first answer.
  - It can fail with `CART_LINE_LIMIT_REACHED`, `CART_QUANTITY_LIMIT`, `IDEMPOTENCY_IN_FLIGHT` or `IDEMPOTENCY_KEY_MISMATCH`.
- **`DELETE /cart/items`** (`clearCart`): empties the cart. It is bodyless (a body is refused with 415) and returns 200 with the empty cart, even if it was already empty.
- **`PATCH /cart/items/{productId}`** (`updateCartItemByProductId`): sets the line's quantity rather than incrementing it.
  - It accepts `application/json` and `application/merge-patch+json`.
  - It never creates a line. It returns 404 `cart.item-not-found` if the cart has no line for the product, and 404 `products.not-found` if the product is no longer shown.
  - Lowering a line is always allowed.
  - It can fail with `CART_QUANTITY_LIMIT`.
- **Schemas referenced**: `CartResponse`, `CartItem`, `AddCartItemRequest` and `UpdateCartItemByProductIdRequest`, all under `#/components/schemas`.

## Relationships
- **`src/modules/antibot/openapi.root.yaml`**: no interaction is visible in the shown portion.
- **`src/modules/cart/asyncapi.domain-events.yaml`**, **`authorization.yaml`** and **`module.yaml`**: companion files for the same module. Nothing visible in the shown portion references them directly.
- **`src/modules/addresses/openapi.yaml`**: the `CART_ADDRESS_*` error codes refer to addresses the caller owns.
- **`src/modules/orders/module.ts`**: the cart codes mention order outcomes. `CART_OPEN_ORDER_LIMIT_REACHED` points to `POST /orders/{id}/cancel`, and `CART_INSUFFICIENT_STOCK` shares a line shape with `ORDER_INSUFFICIENT_STOCK`.

## Notes
- Quantity above availability is not an error on add or patch. It is clamped and reported in `warnings`. Checkout is the real stock gate, and a cart reserves nothing.
- Per-operation `x-error-codes` list only the codes that operation can raise, keyed by status. The module-level `x-error-codes` is the full catalogue.
- Shared responses (`Unauthorized`, `Forbidden`, `NotFound`, `Conflict`, `ValidationError`) and parameters (`IdempotencyKeyHeader`, `ProductIdPathParam`) are `$ref`'d from a shared root contract outside this module's neighbors.
- Several descriptions refer to checkout, payments and reorder (`POST /payments`, `POST /account/email-verification/resend`). Those operations are defined elsewhere, or in the part of this file not shown here.
