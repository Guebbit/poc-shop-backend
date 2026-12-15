---
source: src/modules/cart/services/view.ts
source_sha256: 64e3ebd7393cee846a9c00ba015f6ca9e1b6737d7b8410a470ff3ffe5ef7f1ee
context_sha256: 98ab51474f21cf19560572d1391223ee4c46d8e6972fc80236ce9594ded3ba26
generated_at: 2026-12-15T06:12:06.232912+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/view.ts

## Purpose
The cart projection: turns a stored cart document into the `CartView` a caller reads. It joins cart lines to products, prices them, works out shipping options and the effective shipping choice, judges each line's stock status, and hands the result to the presenter. It is internal to `services/`; `checkout.ts` and `items.ts` share these helpers and neither owns them. A missing cart document is treated as an empty cart, never a 404.

## Key elements
- `CartLine` / `JoinedCartLine` / `isJoined`: a cart item plus its joined `product` (`null` if the id resolves to nothing). `JoinedCartLine` has a non-null product, and `isJoined` is the type guard for it.
- `readCartLines(cart)`: joins lines to products with one `productService.findManyByIds` lookup, not `populate()`. It returns `[]` for a `null` cart. The lookup is unscoped, so soft-deleted or hidden products still join and only hard-deleted ones come back `null`.
- `shippingPriceFor(method, lines, currency)`: the flat rate for a method, or free once the items total reaches the method's `freeAbove`. Every line counts, digital ones included. Both the cart's quote and checkout's charge use it.
- `shippingOptionsFor(joined)`: returns `{ required, options }`. If the basket needs no shipping, `required` is `false` and `options` is empty. Otherwise it keeps the `SHIPPING_METHODS` that fit the basket weight and prices each one.
- `effectiveShippingChoice(stored, options)`: returns the stored method id only if it is still among the fitting options, and `undefined` otherwise. The cart view and checkout share this rule.
- `judgeLine` (private): builds a `JudgedCartLine` from a line and its `LiveAvailability`. It adds `quantityBackordered` and `buyable`; the availability fields come from inventory. A missing stock entry reads as `NOT_FOR_SALE` (out of stock, 0 available).
- `buildView` (private): assembles the `CartView` from already-loaded data. It sums the items, resolves the shipping choice and cost, computes the total, and calls `presentCart`.
- `toCartView(cart, warnings?)`: the main export. It reads the lines, fetches live availability for all product ids in one uncached call, then builds the view. `warnings` carries what the producing write clamped.

## Relationships
- `../model`: supplies `CartDocument`.
- `../domain`: supplies `basketWeight`, `fitsStock`, `needsShipping` and `unitsShippingLater`.
- `../presenter`: supplies `presentCart`, `CartView` and `JudgedCartLine`.
- `../config`: `cartLineMax()` provides the `lineMax` value.
- `@domain-primitives/money`: `NO_MONEY` and `toDecimalString` give the zero shipping cost.
- `@infrastructure/persistence/create-repository`: the `Lean` type for the product document.
- `@modules/delivery`: `SHIPPING_METHODS`, `methodFitsWeight`, `priceShipping` and `StaticShippingMethod`.
- `@modules/products`: `productService`, `isBackorder` and `ProductDocument`.
- `@modules/inventory`: `inventoryService` and the `LiveAvailability` type, used to fetch live availability.
- `@modules/orders`: `sumLineItems` and `orderTotal`.
- `@modules/shop`: `shopCurrency()`.
- `checkout.ts` and `items.ts` (sibling services) are described in the file header as sharing these helpers. `view.ts` does not import them.

## Notes
- The cart has no frozen currency of its own. It always prices in the shop's current `shopCurrency()`, unlike an order.
- `totalPrice` goes through `orderTotal`, which works in minor units. Adding the decimal strings directly would give float artifacts such as 5.5600000000000005.
- Stock is read uncached, once per view, so a line never shows a number a stock move has already changed.
- The joined product is used for pricing and stock and is then dropped. The contract's `CartResponseItem` is `additionalProperties: false`. The comment points to `cartGet` for cases that need the joined product.
- Hidden, deleted and off-sale products all read `out_of_stock`, so `buyable` is `false` for them. Their cart lines are kept so the shopper can remove them.
- `quantityBackordered` is left `undefined` for out-of-stock lines.
