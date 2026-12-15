---
source: src/modules/cart/tests/integration/checkout-terms-version.test.ts
source_sha256: 7b09e93ed5393f1a914c82831c2f1dfcf244cd81c26da6826b500d4719a73486
context_sha256: 0083d7baa534e2d7fb462d7cbbcca1d899c5950824b541110f5a75068b4e968a
generated_at: 2026-12-14T12:23:45.036501+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/checkout-terms-version.test.ts

## Purpose
Integration test verifying that an order placed through `POST /cart/checkout` is stamped with the Terms version in force at placement, in the same way the order freezes its currency. A Terms bump between two checkouts leaves the earlier order on its old version.

## Key elements
- `fillCart(bearer, productId)`: adds one unit of the product via `POST /cart/items` and selects the `pickup` shipping method via `PUT /cart/shipping-method`. Each request must return 200.
- `shopperReady()`: authenticates as `'user'`, gives that user an address, creates a product (price `'10.00'`, `onHand: 10`), and fills the cart. Returns `{ bearer, product }`.
- Test "stamps the order with the version in force at placement": with `NODE_TERMS_VERSION` set to `'2026-11'`, checks out and expects status 201 and `body.termsVersion === '2026-11'`.
- Test "gives two orders two versions when the Terms were bumped between them": checks out under `NODE_TERMS_VERSION='v1'`, refills the cart, checks out under `'v2'`. It expects the first order to keep `'v1'` and the second to have `'v2'`.

## Relationships
- `@tests/http` (`tests/support/http.ts`): provides `api()` for HTTP requests and `authenticateAs()`, which returns `{ user, bearer }`.
- `@tests/checkout-as` (`tests/support/checkout-as.ts`): provides `checkoutAs(bearer)`, used to perform the checkout.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` is called at module level to set up the test database.
- `@tests/environment` (`tests/support/environment.ts`): `withEnvironmentOverrides` temporarily sets `NODE_TERMS_VERSION` around a callback.
- `src/modules/addresses/tests/factories.ts`: `giveAddress` creates the shopper's address.
- `src/modules/products/tests/factories.ts`: `createProduct` creates the product to buy.
- `tests/support/api.ts` is a graph neighbor, but this file doesn't import it directly. It is likely reached through the `@tests/http` alias.

## Notes
- The Terms version is controlled per checkout call through the `NODE_TERMS_VERSION` environment override, not through a request payload.
- In the second test, the overrides wrap only the `checkoutAs` calls. Cart setup happens outside them.
- The cart is refilled between the two checkouts, because the first checkout consumes the cart's contents.
