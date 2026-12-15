---
source: src/modules/addresses/tests/integration/checkout.test.ts
source_sha256: 714c65b20856a2e0bfaf03ac1a5aa25f06bb40ac1fd4c705ef206fbb02124552
context_sha256: a31085702872ddf52b7e431729198f6d81cf105e8bd7cb314b3494613c6d2731
generated_at: 2026-12-14T12:04:26.537085+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/tests/integration/checkout.test.ts

## Purpose
Integration tests for how the address book behaves at checkout. They cover how `cartService.orderConfirm` resolves shipping and billing addresses (default, named, stale or foreign id, or none) and which addresses an order freezes as a snapshot. The file is separate from the rest of the address-book suite because it needs a cart and an order. Its module doc says removing the shop removes this file with it.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `cartWith(userId)`: local helper. It creates one in-stock product and adds quantity 1 to the user's cart through `cartService.addItemById`. It returns the product.
- `describe('checkout and the address')`: covers shipping and general address resolution:
  - With no id given, the default address is snapshotted as the shipping address (`standard` method).
  - A named `addressId` takes precedence over the default.
  - A stale id returns 404 `CART_ADDRESS_NOT_FOUND`. Stock counters (`onHand` 10, `reserved` 0) and the cart contents are left unchanged.
  - Another user's real entry id is refused the same way, and no order is created.
  - A `pickup` order has no shipping address but is billed to the default address.
  - An empty address book returns 422 `CART_BILLING_ADDRESS_REQUIRED`, with nothing reserved.
- `describe('checkout and the billing address')`:
  - With none named, billing is the same as shipping.
  - A named `billingAddressId` is used and leaves shipping unchanged.
  - A digital-only basket (`requiresShipping: false`) freezes billing only, with no shipping address. A named billing id is honored. With no address on file it returns 422.
  - A shipping `addressId` on a digital-only basket returns 409 `CART_ADDRESS_NOT_APPLICABLE`, with no order created.
  - Another user's entry as billing returns 404 `CART_ADDRESS_NOT_FOUND`.
  - A test that bills to a country (JP) outside the ship-to countries is present, but its body is cut off in the source I was given.

## Relationships
- `addressService` (`../../service`): used to `create` and `list` address entries for the test setup.
- `cartService` (`@modules/cart`): the system under test. Tests call `addItemById`, `setShippingMethod`, `orderConfirm` and `getForBadge`.
- `./fixtures`: supplies the `HOME` and `OFFICE` address fixtures. HOME is Ada Lovelace, Via Roma 1. OFFICE is labelled `office`, Via Milano 2.
- `@tests/setup-test-db` and `@tests/callers`: provide `setupTestDb` and `testCallerContext`, which is passed to `orderConfirm`.
- Factories: `createUser` (users), `createProduct` and `countersOf` (products), and `countOrders` (orders). Together they create fixtures and check persisted state.

## Notes
- Failed checkouts are asserted to leave state untouched. The address check runs before any stock is held, so `reserved` stays 0 and no order exists.
- Results are a discriminated `success` object, so assertions use patterns like `result.success && result.data?.toJSON()...`.
- The foreign-id tests create users with explicit `email` and `username` values (the owner uses `username: 'admin'`).
- The "another user's entry" test documents that `addressService.resolve` looks ids up only in the caller's own book. The test exists to protect the ownership invariant, so a foreign id cannot silently downgrade to "no address".
