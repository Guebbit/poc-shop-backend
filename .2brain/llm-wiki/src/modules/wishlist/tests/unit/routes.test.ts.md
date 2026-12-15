---
source: src/modules/wishlist/tests/unit/routes.test.ts
source_sha256: 306dcf57807bfc7f82b983b966cd081080cc8231e77a302ccb94698f38ed6eb2
context_sha256: bee50b4e87df9caa1c0381978898e3cff140cf6d793344554b7c42b2fb31e711
generated_at: 2026-12-14T15:06:41.181857+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/tests/unit/routes.test.ts

## Purpose
Unit test that pins the wishlist router's route table: which endpoints are mounted, in what order, and which guards protect them. It asserts the wishlist is fully authenticated, has no admin surface, and uses no permission keys.

## Key elements
- **Route table test**: `routeSignatures(router)` must equal, in order: `GET /`, `POST /items`, `POST /items/:productId/move-to-cart`, `DELETE /items/:productId`.
- **Session test (`it.each`)**: each of the four signatures must have `isAuth` among its guards (`guardsOn(router, signature)`).
- **Admin-free test**: filters all signatures for any guarded by `requirePermissionGuard` and expects an empty list.

## Relationships
- Imports `router` from `@modules/wishlist/routes` (`src/modules/wishlist/routes.ts`), the router under test.
- Imports `routeSignatures` and `guardsOn` from `@tests/routes` (`tests/support/routes.ts`), helpers that list a router's `METHOD path` signatures and the guard names on a given route.

## Notes
- The ordered `toEqual` means adding, removing, or reordering a route fails the test and forces the table to be updated.
- The third test fails if any route gains `requirePermissionGuard`. Its comment says no operator view of other users' wishlists exists, and that moving an item to the cart needs no key because every account shops.
- Tests inspect the router's structure only. No requests are made and no handlers are run.
