---
source: src/modules/wishlist/tests/integration/service.test.ts
source_sha256: 9594aa6f1d0096d1b4551edea147d39aa9a61940a7ca1c9e1b05cb5e62731792
context_sha256: 0c393b4f951b076a42cb1300b584eaee79be5a43a6f2441a2ab08589912fedfa
generated_at: 2026-12-14T15:05:59.180458+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/tests/integration/service.test.ts

## Purpose
Integration tests for `wishlistService` against a real test database. They cover the service's rules: saving is idempotent, only publicly visible products can be saved, the list size is capped, and move-to-cart writes the cart before dropping the saved line. A refusal therefore leaves the product "still saved", never "vanished". The module's event subscriptions that clean up after product and user deletions are also described as covered, though the visible part of the file doesn't show those tests.

## Key elements
- `setupTestDb()`: sets up the database for the suite.
- `jest.mock('@infrastructure/observability/analytics', …)`: replaces `emitAnalyticsEvent` with a `jest.fn()` and keeps the other real exports. The file says it is replaced rather than spied on, and points to `tests/support/ports.ts` for why.
- `savedIds(userId)`: helper that returns the product ids from `wishlistService.get`.
- `withCap(body)`: runs a test with `NODE_WISHLIST_MAX=3` via `withEnvironmentOverrides`.
- `saveProducts(userId, count)`: creates and saves `count` products and returns their ids in save order.
- Test groups:
  - `wishlistRepository.addLine`: `added` is true only the first time.
  - `get: ids only`: the view holds only `productId`s, whatever the product's state (sold out, off-sale or hidden). An off-sale product can be saved. When `moveToCart` adds nothing, the line stays saved and the result carries a `MERCHANDISE_OUT_OF_STOCK` warning.
  - `exportLines`: returns product ids only, with no availability.
  - `add`:
    - Saving is idempotent.
    - `WISHLIST_ITEM_ADDED` analytics fires once, however many times the same product is saved.
    - Soft-deleted and inactive products are refused with 404.
  - `the wishlist cap`:
    - A new product past the cap gets a 409 with code `WISHLIST_LIMIT_REACHED`.
    - A product that is already saved still gets 200 at the cap.
    - Removing a line frees a slot.
    - A concurrent burst of 8 saves leaves exactly 3.
  - `remove`: removes only the named line, and answers 404 for a line the caller doesn't hold.
  - `moveToCart`: the visible part starts with the case where the product lands in the cart and the saved line is dropped.

## Relationships
- Under test: `wishlistService` (`@modules/wishlist/service`) and `wishlistRepository` / `WISHLIST_LIMIT_REACHED` (`../repository`).
- `../../analytics`: supplies `wishlistAnalyticsEvents`, used to assert on `WISHLIST_ITEM_ADDED`.
- `@infrastructure/observability/analytics` (`src/infrastructure/observability/analytics/index.ts`): mocked, and `observePort` from `@tests/ports` watches `emitAnalyticsEvent`.
- `src/modules/users/tests/factories.ts` (`createUser`) and `src/modules/products/tests/factories.ts` (`createProduct`): build fixtures.
- `productService` (`src/modules/products`): used to deactivate a product with `updateById`.
- `cartService` (`src/modules/cart`): `getForBadge` checks the cart after `moveToCart`.
- `userService` (`src/modules/users`): imported by the test. Its use isn't visible in the shown portion.
- `src/kernel/registry.ts` (`registerModules`), `src/kernel/events.ts` (`resetDomainEvents`), `src/kernel/outbox.ts` (`settleOutboxNudges`) and `src/modules.ts` (`enabledModules`): imported for module and event wiring. Their use falls in the part of the file not shown.
- `@tests/*` helpers: `setup-test-db`, `environment`, `response` (`asReject`, `asSuccess`) and `callers` (`testCallerContext`, `callerContextAs`).

## Notes
- The cap tests rely on `withCap` so they don't have to save 250 products. The comment above them says the cap is enforced in the write's own update, so it holds under concurrency.
- `GET /wishlist` is never paginated, which is why the list is bounded at save time.
- `get` answers ids only. Availability is a separate read, not part of the wishlist view.
