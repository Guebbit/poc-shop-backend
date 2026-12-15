---
source: src/modules/cart/services/checkout.ts
source_sha256: c150fe0d1beffcb9fd5cb014a79848bcbc8a525eebda16207379af2ea404cce1
context_sha256: 6d28b9c6d34c7f469854bc6a811e5e2712491b6a9739aa29eb22f321eda2c123
generated_at: 2026-12-14T12:20:39.269694+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/checkout.ts

## Purpose
Checkout service for the cart module. Per its module doc, it is the one cart operation that writes to another module's collection, and the only one where a race can cost a customer money. The visible portion contains the pre-flight resolution steps that run before any stock is held, so that a bad payment method, shipping method or address refuses the checkout while nothing has been written. The main `runCheckout` flow (referenced in comments) is beyond the visible excerpt.

## Key elements
- `CheckoutChoices` (type): `Partial<CheckoutRequest>`. It holds the buyer's optional choices: `addressId`, `billingAddressId`, `paymentMethod` (defaults to `card`), `notes`, and `expectedTotal`. A checkout that would charge a different amount or currency than `expectedTotal` is refused with `CART_TOTAL_CHANGED` before anything is held.
- `PreflightOutcome<T>` (internal type): either `{ ok: true, ...T }` or `{ ok: false, reject: ResponseReject }`.
- `toOrderAddress(address)`: snapshots an address-book entry into an `OrderAddress`. It walks `POSTAL_ADDRESS_FIELDS`, copies only defined values, and leaves out book metadata such as `_id` and `default`.
- `resolvePaymentMethod(userId, paymentMethod = 'card')`: runs three checks in order, each returning a 409 reject on failure:
  1. The method must appear in `paymentService.listPaymentMethods()` (`CART_PAYMENT_METHOD_NOT_AVAILABLE`).
  2. The user must have no purchase hold from `orderService.purchaseHoldOf` (`CART_PURCHASE_HOLD`, with `until`, `reason` and optional `note`).
  3. The count from `orderService.openUnpaidOrderIds` must be below `maxOpenUnpaidOrdersPerAccount()` (`CART_OPEN_ORDER_LIMIT_REACHED`, with `orderIds`).
- `resolveShipping(userId, addressId, shippingMethodId, basketShips)`: resolves which shipping method and address apply.
  - An unknown method returns `shippingMethodNotFound()`.
  - A physical basket with no method resolves no address. `evaluateShippingRequirement` refuses that case later.
  - If nothing ships to an address (no method, or a method with `requiresAddress` false), an explicit `addressId` is refused with 409 `CART_ADDRESS_NOT_APPLICABLE`.
  - Otherwise it resolves the address through the address service. A `null` result gives 404 `CART_ADDRESS_NOT_FOUND`. A country outside `shipToCountries()` gives 422 `CART_SHIP_TO_COUNTRY_NOT_SUPPORTED`.
- `resolveBilling(userId, billingAddressId, shippingAddress)`: every order needs a billing address (the invoice prints it, per EU VAT Directive Art. 226).
  - With no `billingAddressId` and a resolved shipping address, it reuses the shipping address.
  - Otherwise it resolves the entry through the address service. A `null` result gives 404 `CART_ADDRESS_NOT_FOUND`. An `undefined` result gives a 422 rejection built with `fieldError('billingAddressId', ...)` (documented as `CART_BILLING_ADDRESS_REQUIRED`). The visible code stops partway through this rejection.

## Relationships
- **`@modules/addresses`** (`src/modules/addresses/index.ts`): the file imports `addressService` and the `AddressItem` type from this module. `addressService` looks up the caller's address-book entries, and `AddressItem` is the input to `toOrderAddress`, `resolveShipping` and `resolveBilling`.
- **`@domain-primitives/postal-address`**: `POSTAL_ADDRESS_FIELDS` drives the address snapshot copy.
- **`@domain-primitives/money`**: `fitsCurrency` and `toMinorUnits` are imported. The visible code does not use them.
- **`@infrastructure/http/response`**: `generateReject`, `fieldError`, `generateSuccess` and the `ResponseReject`/`ResponseSuccess` types build the 4xx rejections.
- **`@infrastructure/http/errors`**: `rejectDatabaseEnvelope` is imported but not used in the visible portion.
- **`@infrastructure/i18n`** (`catalog`, `context`, `index`): `t()` produces the localized error messages. `getDefaultLocale` is imported but not used in the visible portion.
- **`@infrastructure/observability/analytics`** and **`../analytics`**: `emitAnalyticsEvent`, `buildAnalyticsBase` and `cartAnalyticsEvents` are imported but not used in the visible portion.
- **`../config`**: `maxOpenUnpaidOrdersPerAccount()` supplies the open-order cap, and `cartLineMax` is imported.
- **`../domain`**: `evaluateCheckout`, `evaluateShippingRequirement` and `needsShipping` are imported. Comments say `evaluateShippingRequirement` makes the shipping-cost, method-fit and missing-address decisions later.
- **Other imports**: `orderService`, `paymentService`, `findShippingMethod`, `shipToCountries` and `ERROR_CODES`. The file also imports `inventoryService`, `userService`, `cartRepository`, `./view`, `./preorder` and `./errors`, which are not used in the visible portion.
- **Not imported by this file**: `src/infrastructure/adapters/logger.ts` and `src/modules/addresses/model.ts`/`service.ts` are listed as graph neighbors, but no direct use is visible in this excerpt.

## Notes
- Pre-flight functions return a result object instead of throwing. A caller must check `ok` and return `reject` as the response.
- Nothing ships to an address for an all-digital basket or a pickup method. In that case no shipping address is resolved, not even the default one, so the order never freezes an address nobody ships to.
- `paymentMethod = 'card'` is a default parameter, so an explicit `undefined` from the route also yields `card`.
- The method list is read from `paymentService.listPaymentMethods()` so that checkout and `GET /payments/methods` cannot disagree.
- The open-order cap applies to every payment method, because each unpaid order holds stock. The purchase hold blocks checkout only, not payment of an existing order.
- A named but non-existent shipping method, address, or billing address is refused before any stock moves.
