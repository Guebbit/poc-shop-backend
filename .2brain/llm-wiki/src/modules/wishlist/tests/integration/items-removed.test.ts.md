---
source: src/modules/wishlist/tests/integration/items-removed.test.ts
source_sha256: c2157ea8d65d483f683bde65f360a65a395c3ae2ca7ee89ce1a94f53bfb38a2f
context_sha256: 2a67f642979f8395f49f2cd2b115d145bf8719972bccfc3dd2fcc0a53fb2d278
generated_at: 2026-12-15T06:35:53.997876+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/tests/integration/items-removed.test.ts

## Purpose
Integration test for `wishlistService.removeByProductId`. It checks that the service announces a `WISHLIST_ITEMS_REMOVED` domain event naming the users whose wishlists held the removed product, along with the product's titles. It also checks that the service announces nothing when no wishlist held the product. The module doc says this exists so `notifications` never writes a message about nothing.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `announced`: a `jest.fn()` subscribed to `WISHLIST_ITEMS_REMOVED`. `beforeEach` calls `resetDomainEvents()`, resets the mock, then re-subscribes it with `onDomainEvent`.
- Test "announces whose wishlists held the product, with its names":
  - Creates a user and a product, then adds the product to the user's wishlist with `wishlistService.add(..., testCallerContext)`.
  - Calls `removeByProductId(productId, { en: 'Blue mug' })`.
  - Expects exactly one call to the handler. The payload is `{ userIds: [saver.id], productId, titles: { en: 'Blue mug' } }`, and the second argument is `expect.anything()`.
- Test "announces nothing when no wishlist held it": creates a product that no one wishlisted, calls `removeByProductId`, and expects the handler was not called.

## Relationships
- `wishlistService` (`../../service`): the unit under test, using its `add` and `removeByProductId` methods.
- `WISHLIST_ITEMS_REMOVED` (`../../events`): the event the test subscribes to.
- `onDomainEvent` and `resetDomainEvents` (`@kernel/events`): used to subscribe the mock and to clear handlers between tests.
- `createUser` (`@modules/users/tests/factories`) and `createProduct` (`@modules/products/tests/factories`): create the fixtures.
- `setupTestDb` (`@tests/setup-test-db`) and `testCallerContext` (`@tests/callers`): the shared test DB setup and the caller context passed to `add`.

## Notes
- The describe block is named `productRemoveFromWishlistsById`, which doesn't match the method under test, `removeByProductId`.
- `removeByProductId` takes the titles as an argument, and the event payload passes them through.
- The handler's second argument is only asserted as `expect.anything()`, so its contents aren't checked here.
