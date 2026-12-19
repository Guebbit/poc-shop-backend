---
source: src/modules/addresses/tests/factories.ts
source_sha256: 4d5cb0eb1b11e3bac2f46aef20dabbaab2414ca2c2b59f7fcdad61538058042f
context_sha256: 4d5ca804527ab2c1bf52aeda4b90f72f9e17e320d41f41065232f68a3c236900
generated_at: 2026-12-19T11:19:16.927681+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/tests/factories.ts

## Purpose
Test helper for suites that touch the database. It gives an account an address-book entry so checkout flows can proceed. Every checkout order carries a billing address. Placing an order for an account with an empty address book is refused with `CART_BILLING_ADDRESS_REQUIRED`. This helper avoids that error in tests that are about something else.

## Key elements
- `giveAddress(userId: string): Promise<void>`: calls `addressService.create` for the given account with a fixed entry. The entry has label `home`, full name `Ada Lovelace`, street `Via Roma 1`, city `Modena`, zip `41121` and country `IT`. Per its doc comment, this entry becomes the account's default. The promise resolves to `undefined`, so the created record is not returned.

## Relationships
- Depends on `src/modules/addresses/service.ts`, whose `addressService` it imports and calls. Calls go through the real service.
- The other neighbors are test files in the cart and account modules: the cart integration tests (`src/modules/cart/tests/integration/` — backorder, checkout-expected-total, checkout-interleavings, checkout-stock-moved, checkout-tax-rate-missing, checkout-terms-version, line-availability, merge, preorder, product-removal-protects-orders, stock-flag, stock), `src/modules/cart/tests/contract/api.contract.test.ts` and `src/modules/account/tests/contract/shop.contract.test.ts`. They sit in the same dependency graph as this helper, and the checkout and order-placing ones are the ones that need a billing address.

## Notes
- The address data is hard-coded, so every call creates an identical entry. Calling it more than once for the same account adds another entry to that account's book.
- The helper is for tests that use a real database. The file's module doc describes it as being for "a sibling's tests that touch the database".
