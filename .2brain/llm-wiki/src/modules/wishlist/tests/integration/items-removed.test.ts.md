---
source: src/modules/wishlist/tests/integration/items-removed.test.ts
generated_at: 2026-12-14T15:05:49.222450+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/tests/integration/items-removed.test.ts

## Purpose
Integration test verifying that `wishlistService.removeByProductId` publishes a `WISHLIST_ITEMS_REMOVED` domain event listing the users whose wishlists held the removed product (plus the product's titles), and publishes nothing when no wishlist held it. This ensures the `notifications` module never writes a message about nothing.

## Key elements
- `describe('productRemoveFromWishlistsById')` — the single suite; its `beforeEach` calls `resetDomainEvents()`, resets the `announced` mock, and subscribes it to `WISHLIST_ITEMS_REMOVED` via `onDomainEvent`.
- `announced` — a `jest.fn()` used as the event listener.
- Test 1, "announces whose wishlists held the product, with its names" — creates a user and a product, adds the product to the user's wishlist with `wishlistService.add(..., testCallerContext)`, then calls `removeByProductId(productId, { en: 'Blue mug' })`. It expects exactly one call with payload `{ userIds: [saver.id], productId, titles: { en: 'Blue mug' } }` and a second argument matched by `expect.anything()`.
- Test 2, "announces nothing when no wishlist held it" — creates a product that is on no wishlist, calls `removeByProductId`, and expects the listener was not called.

## Relationships
- `src/modules/wishlist/service.ts` — provides `wishlistService` (including the `add` and `removeByProductId` methods used here), the code under test.
- `src/modules/wishlist/events.ts` — provides the `WISHLIST_ITEMS_REMOVED` event name.
- `src/kernel/events.ts` — provides `onDomainEvent` and `resetDomainEvents`, used to capture and isolate events.
- `src/modules/users/tests/factories.ts` — `createUser` supplies the saver.
- `src/modules/products/tests/factories.ts` — `createProduct` supplies the product.
- `tests/support/callers.ts` — `testCallerContext` is passed to `wishlistService.add`.
- `tests/support/setup-test-db.ts` — `setupTestDb()` is called at module level to prepare the test database.

## Notes
- The `describe` title (`productRemoveFromWishlistsById`) doesn't match the method actually tested (`removeByProductId`).
- `removeByProductId` takes the product titles as an argument; the test passes them in, and the event payload carries them through unchanged.
- Product ids are converted with `String(product._id)`, while the user id is used as `saver.id` directly.
