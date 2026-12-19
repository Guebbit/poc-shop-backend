---
source: src/modules/orders/services/place.ts
source_sha256: d6e428994c6ceef15d65127f63c2150197dd66bfd11f579abaa21ad96d707e04
context_sha256: 6855e6d25249db2b823020e9e34525083b4a8cbe7010f8a31042d86390de55db
generated_at: 2026-12-19T11:45:46.710776+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/place.ts

## Purpose
Holds `placeOrder`, the single function that writes a new order. Both the admin `create` in `crud.ts` and `@modules/cart` checkout go through it, so the write happens in one place. It freezes the lines, holds stock, allocates the order number and writes the row. It returns a plain verdict instead of an HTTP response, and each caller maps that verdict to its own wire format.

## Key elements
- **`placeOrder(input)`**: the main export. It returns a `PlaceOrderOutcome` and does not reject on refusals. In the visible code, the steps run in this order:
  1. `checkOrderLines` validates the lines.
  2. `missingRates` checks that every tax class has a VAT rate in force. If any is missing, it emits `ORDER_TAX_RATE_MISSING` and returns `tax-rate-missing`.
  3. `freezeOrderLines` freezes the lines.
  4. `resolveTaxRate('standard')` resolves the standard rate.
  5. A new `ObjectId` is generated up front.
  6. `inventoryService.reserveForOrder` takes the stock hold. A refused hold returns `insufficient-stock` with shortfalls.
- **`PlaceOrderInput`**: the input type. Its fields are `userId?`, `email`, `locale`, `lines`, `paymentMethod?`, `shipping?`, `billingAddress?`, `notes?`, `termsAccepted?` and `commitWith?`.
- **`PlaceOrderLine`**: one line, made of `{productId, quantity}`, its resolved `ProductSnapshot` (which may be null or undefined) and an optional `backorder: { restockDate? }`.
- **`PlaceOrderShipping`**: the shipping half of an order, already resolved by the caller. It holds `address?`, `method?` (an id plus `priceFor(frozenLines)`) and `holdMinutes?`.
- **`PlaceOrderOutcome`**: the verdict union. It is `ok: true` with the order, or `ok: false` with one of these reasons: `no-lines`, `product-missing`, `insufficient-stock` (with `shortfalls`), `tax-rate-missing` (with `lines`) or `superseded`.
- **`MissingRateLine`**: a line whose tax class has no rate, with `productId`, `title` and `taxClass`.
- **`missingRates`** (internal): looks up the rate for each product's tax class, and always includes `'standard'`, via `taxRulesService.rateFor`.
- **`withOwedLines`** (internal): after the hold, it adds owed-quantity and promise-date data to the frozen lines. It uses `owedLineOf` and `BACKORDER_PROMISE_DAYS`.
- **`OrderSuperseded`** (internal): an error thrown inside the transaction to abort it when `commitWith` returns `false`.

## Relationships
- **`domain/rules`**: `checkOrderLines` pre-validates the lines.
- **`domain/backorder`**: `owedLineOf` computes the owed units and promise date for backorder lines.
- **`model`**: supplies the `OrderDocument` and `OrderDocumentItem` types.
- **`events`**: supplies `ORDER_TAX_RATE_MISSING`, which is emitted through `@kernel/events` (`emitDomainEvent`).
- **`@kernel/outbox`**: `announceInTransaction` is imported.
- **`@modules/inventory`**: `inventoryService` takes the stock hold, and the `StockShortfall` type is used for refusals.
- **`@modules/account`**: `termsVersion` supplies the Terms version that is frozen when `termsAccepted` is set.
- **`@infrastructure/persistence/create-repository`**: `toObjectId` coerces `userId`.
- **`@infrastructure/adapters/logger`**: `logger` is imported.
- **`@modules/cart/services/checkout`**: a caller. Its cart clear is passed in as `commitWith`.
- **Other imports, not in the neighbor list**: `./snapshot`, `./order-numbering`, `./announce`, `./timeline`, `../repository`, `@modules/products`, `@modules/tax-rules` and `@modules/shop`.

## Notes
- **Hold before write.** A refused hold burns neither an order row nor an order number. If the write fails after a successful hold, the hold has to be unwound by hand. A crash between the two leaves only a hold, which expires through the reservation sweep.
- **Stock is reserved, not sold.** Units stay on the shelf until payment lands or the hold ends.
- **Preorder and backorder lines.** A preorder line claims the allowance with `kind: 'backorder'`. A backorder line takes the shelf first (`spill: true`) and claims only the rest.
- **Caller responsibilities.** Payment-method validation, the open-order cap, resolving the shipping address and method, cart pre-flight and cart clearing all stay with the caller.
- **`commitWith` semantics.** It runs inside the order's transaction after the write. Resolving `false` or rejecting aborts everything, so nothing is written or announced, and the verdict is `superseded`.
- **Walk-in orders.** Orders with no `userId` are stamped for retention immediately.
- **`paymentMethod` default.** `undefined` behaves like `'card'`.
