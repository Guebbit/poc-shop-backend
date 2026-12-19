---
source: src/modules/addresses/tests/integration/checkout.test.ts
source_sha256: 262c27dc76a18d7643f0a398921e91cac40423c381340188852fee1410739fc2
context_sha256: 7d7d99c93a042c5af8c5c45a13e5eb28cc2333468fcdd9393937d2b2280f8b1c
generated_at: 2026-12-19T11:19:25.757384+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/tests/integration/checkout.test.ts

## Purpose
Integration tests for how the address book behaves at checkout. They cover the resolver's three-way outcome (default, named entry, or refusal) and what an order snapshots as its shipping and billing addresses. The file is separate from the rest of the address-book suite because it needs a cart and an order. Removing the shop module takes this file with it.

## Key elements
- `setupTestDb()` and `beforeEach(seedStartingRates)` give each test a database with starting tax rates.
- `cartWith(userId)` is a local helper. It creates an in-stock product and adds one unit to the user's cart through `cartService.addItemById`.
- `describe('checkout and the address')` covers shipping and general address resolution:
  - With no id named, the order snapshots the default address.
  - A named `addressId` wins over the default.
  - A stale id or another user's entry returns 404 `CART_ADDRESS_NOT_FOUND`. No order is created, and the product's `onHand` (10) and `reserved` (0) are unchanged. The cart still holds its item.
  - A `pickup` order has no shipping address but is still billed to the default address.
  - An empty address book returns 422 `CART_BILLING_ADDRESS_REQUIRED`, and nothing is reserved.
- `describe('checkout and the billing address')` covers billing:
  - With no billing id named, billing is the shipping address ("same as shipping").
  - A named `billingAddressId` is used for billing and leaves shipping alone.
  - A digital-only basket (`requiresShipping: false`) freezes no shipping address and bills to the default or the named entry.
  - A digital-only checkout with no address on file returns 422 `CART_BILLING_ADDRESS_REQUIRED`.
  - Passing a shipping `addressId` on a digital-only basket returns 409 `CART_ADDRESS_NOT_APPLICABLE` and creates no order.
  - Another user's entry used as billing returns 404 `CART_ADDRESS_NOT_FOUND` and creates no order.
  - One test is named to show that billing is not held to the ship-to countries, unlike shipping. It uses a `country: 'JP'` address. The rest of that test is not visible here.

## Relationships
- **`../../service`** (`addressService`): used to `create` and `list` addresses. The tests look up entry ids from `list`.
- **`@modules/cart`** (`cartService`): the code under test. The tests call `addItemById`, `setShippingMethod` (`standard` or `pickup`), `orderConfirm` and `getForBadge`.
- **`./fixtures`**: supplies the `HOME` ("Ada Lovelace", Via Roma 1) and `OFFICE` (Via Milano 2) address fixtures.
- **Factories**:
  - `createUser` comes from the users factories.
  - `createProduct` and `countersOf` come from the products factories.
  - `countOrders` comes from the orders factories.
  - `seedStartingRates` comes from the tax-rules factories.
- **`@tests/setup-test-db`** and **`@tests/callers`**: provide the database lifecycle and `testCallerContext`, which is passed to `orderConfirm`.

## Notes
- `orderConfirm`'s third argument is an optional object with `addressId` and/or `billingAddressId`. Results are discriminated on `success`, and refusals carry a `status` and `errors[0].code`.
- The tests assert that address checks run before any stock is held. The 404 and 422 cases verify that `reserved` stays 0.
- The foreign-entry test does more than check that an id exists. As its comment says, `resolve` looks the id up in the caller's own book, so a stranger's real id takes the same path as an invented one. The test pins ownership, so a foreign or stale id cannot silently fall back to "no address".
- Tests that need a second user pass explicit `email` and `username` values to `createUser`.
