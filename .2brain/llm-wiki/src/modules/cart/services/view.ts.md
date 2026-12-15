---
source: src/modules/cart/services/view.ts
generated_at: 2026-12-14T12:22:30.187923+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/view.ts

## Purpose
The cart projection: turns a stored cart document into the `CartView` a caller reads. It joins lines to products, prices them, works out shipping options and the effective shipping choice, and judges each line's stock. It is internal to `services/`, and `checkout.ts` and `items.ts` share its helpers. A missing cart document is treated as an empty cart, never a 404.

## Key elements
- `CartLine` / `JoinedCartLine` / `isJoined`: a cart item plus its `product` (`Lean<ProductDocument> | null`). `JoinedCartLine` is the narrowed type where the product exists, and `isJoined` is the type guard for it.
- `readCartLines(cart)`: joins a cart's lines to products with one `productService.findManyByIds` query. It returns `[]` for a `null` cart. The lookup is unscoped, so soft-deleted or hidden products still join. Only hard-deleted ones come back as `product: null`.
- `shippingPriceFor(method, lines, currency)`: the flat rate for a method, or free once the whole items total (digital lines included) reaches `freeAbove`. It delegates to `priceShipping` with `sumLineItems`.
- `shippingOptionsFor(joined)`: returns `{ required, options }`. A basket that doesn't `needsShipping` gets `required: false` and no options. Otherwise it keeps the `SHIPPING_METHODS` that fit the basket weight and prices each one.
- `effectiveShippingChoice(stored, options)`: returns the stored shipping method id only if it is still among the fitting options, and `undefined` otherwise.
- `judgeLine` (private): builds a `JudgedCartLine` from a line and its `LiveAvailability`. It sets `quantityBackordered` and `buyable`. A missing stock entry falls back to the `NOT_FOR_SALE` constant (`out_of_stock`, 0, 0).
- `buildView` (private): assembles the `CartView` from already-fetched data, with no further reads. It prices at the shop's current currency and computes the shipping cost and total. It then calls `presentCart`.
- `toCartView(cart, warnings?)`: the main export. It reads the lines, fetches live availability for the whole cart in one call, then builds the view.

## Relationships
- **`src/modules/delivery/index.ts`** (`SHIPPING_METHODS`, `methodFitsWeight`, `priceShipping`): the barrel this file imports shipping methods and pricing from.
- **`../domain`** (`basketWeight`, `fitsStock`, `needsShipping`, `unitsShippingLater`): the pure rules used for weight, stock fit, shipping need and backorder counts.
- **`../presenter`**: `presentCart` produces the `CartView`, and `CartView` and `JudgedCartLine` are its types.
- **`../config`**: `cartLineMax()` provides the per-line maximum.
- **`../model`**: `CartDocument` is the input type.
- **`@domain-primitives/money`**: `NO_MONEY` and `toDecimalString` give the zero shipping cost.
- **`@infrastructure/persistence/create-repository`**: the `Lean` type.
- **Sibling services** (`checkout.ts`, `items.ts`): reuse these helpers (`shippingPriceFor`, `effectiveShippingChoice`, `readCartLines` and others) so the cart's quote and checkout's charge cannot disagree.
- **Other modules**: `orderTotal` and `sumLineItems` come from `@modules/orders`, and `shopCurrency()` from `@modules/shop`. `isBackorder` and `productService.findManyByIds` come from `@modules/products`, and `inventoryService.liveAvailabilityOf` from `@modules/inventory`.

## Notes
- A cart has no frozen currency. It always prices against the shop's current currency, unlike an order.
- `totalPrice` comes from `orderTotal`, which works in minor units, to avoid float errors such as `5.5600000000000005`.
- Availability is read uncached, once per cart. The wording and numbers come from inventory, and only `quantityBackordered` and `buyable` are computed here.
- `quantityBackordered` is left `undefined` for `out_of_stock` lines. A line is `buyable` only if it is not `out_of_stock` and its quantity fits the available stock when a quantity is reported.
- The joined `product` is dropped from the response, because the OpenAPI `CartResponseItem` schema is `additionalProperties: false`. Use `cartGet` where the joined product is needed.
- Lines are joined through `productService`, not Mongoose `populate()`, so `productId` is kept next to `product`.
