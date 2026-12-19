---
source: src/modules/cart/services/checkout.ts
source_sha256: cce73bf679f1161333d8d43ae86fbd87b05267013e134d836b47beeb5a31d467
context_sha256: 6d28b9c6d34c7f469854bc6a811e5e2712491b6a9739aa29eb22f321eda2c123
generated_at: 2026-12-19T11:24:00.816197+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/checkout.ts

## Purpose
Implements the cart checkout operation. The module doc calls it the one cart operation that writes to another module's collection, and the only one where a race can cost a customer money. The visible part of the file holds the pre-flight steps that run before any stock is held. Each step either resolves what checkout needs (payment method, shipping method and address, billing address) or returns a rejection. The main `runCheckout` function is referenced here but not visible.

## Key elements
- `CheckoutChoices` (exported type): `Partial<CheckoutRequest>`, the buyer's optional choices:
  - `addressId`: the book entry to ship to. Omitted means the default entry.
  - `billingAddressId`: the book entry to invoice. Omitted means "same as shipping", or the default entry when nothing ships to an address.
  - `paymentMethod`: a method id. Omitted means `card`.
  - `notes`: free text left for the order.
  - `expectedTotal`: the total the buyer was shown. A checkout that would charge another amount or currency is refused with `CART_TOTAL_CHANGED` before anything is held.
- `PreflightOutcome<T>`: the shared result shape, either `{ ok: true, ...T }` or `{ ok: false, reject }`.
- `toOrderAddress`: copies an address-book entry into an `OrderAddress` snapshot. It iterates `POSTAL_ADDRESS_FIELDS`, so the entry's `_id` and `default` can't leak into the order, and absent fields such as phone stay absent.
- `resolvePaymentMethod(userId, paymentMethod = 'card')`: runs three checks in order, each rejecting with 409:
  - The method must be offered by `paymentService.listPaymentMethods()` (`CART_PAYMENT_METHOD_NOT_AVAILABLE`).
  - The account must have no purchase hold (`CART_PURCHASE_HOLD`). The rejection details carry `until`, `reason` and an optional `note`.
  - The open unpaid order count must be under `maxOpenUnpaidOrdersPerAccount()` (`CART_OPEN_ORDER_LIMIT_REACHED`). The rejection details list the `orderIds`.
- `resolveShipping(userId, addressId, shippingMethodId, basketShips)`: resolves which shipping method and address apply.
  - An unknown method id gives `shippingMethodNotFound()`.
  - A physical basket with no method resolves no address. A later step refuses it as `CART_SHIPPING_METHOD_REQUIRED`.
  - If the method doesn't require an address (pickup) or there is no method, an explicit `addressId` is refused with 409 `CART_ADDRESS_NOT_APPLICABLE`. Otherwise no address is resolved.
  - Otherwise the address is resolved through `addressService.resolve`. `null` gives 404 `CART_ADDRESS_NOT_FOUND`. A country outside `shipToCountries()` gives 422 `CART_SHIP_TO_COUNTRY_NOT_SUPPORTED`.
- `resolveBilling(userId, billingAddressId, shippingAddress)`: every order needs a billing address.
  - With no id given and a shipping address resolved, it reuses the shipping address.
  - Otherwise it calls `addressService.resolve`. `null` gives 404.
  - `undefined` gives a 422 field error on `billingAddressId`. The rest of this branch is not visible.

## Relationships
- `@modules/addresses` (`addressService`, `AddressItem`): the address book. `resolve` looks up shipping and billing entries for the caller.
- `@domain-primitives/postal-address`: supplies `POSTAL_ADDRESS_FIELDS`, which drives the address snapshot.
- `@domain-primitives/money`: `fitsCurrency` and `toMinorUnits` are imported. Their use is not visible in this part of the file.
- `@infrastructure/http/response`: `generateReject`, `fieldError` and `generateSuccess` build the rejection and success envelopes.
- `@infrastructure/http/errors`: `rejectDatabaseEnvelope` is imported.
- `@infrastructure/i18n`: `t()` localizes the rejection messages, and `getDefaultLocale` is imported.
- `@infrastructure/observability/analytics` and `../analytics` (`cartAnalyticsEvents`): imported for emitting checkout analytics events.
- `../config`: `maxOpenUnpaidOrdersPerAccount` and `cartLineMax`.
- `../domain`: `evaluateCheckout`, `evaluateShippingRequirement` and `needsShipping` hold the checkout rules. `resolveShipping` defers to `evaluateShippingRequirement` for the cases it doesn't handle.
- Other modules: `orders` (`purchaseHoldOf`, `openUnpaidOrderIds`), `payments`, `delivery` (`findShippingMethod`), `shop` (`shipToCountries`, `shopCurrency`), `inventory` and `users`.
- Sibling services: `./view`, `./preorder` and `./errors`.

## Notes
- The pre-flight steps are ordered so that nothing has been written when they reject. Stock isn't held until they pass.
- The payment checks apply to every method. The open-order cap is there to stop one account hoarding stock across unpaid orders.
- The purchase hold only closes checkout. Paying an existing order is a separate path.
- Refusing an explicit `addressId` when nothing ships (409) is deliberate. It matches the status `CART_SHIPPING_NOT_APPLICABLE` already uses.
- A missing default shipping address is not rejected inside `resolveShipping`. `evaluateShippingRequirement` refuses it later as `CART_ADDRESS_REQUIRED`.
- Payment method listing reuses `GET /payments/methods`' own list, so the two can't disagree.
