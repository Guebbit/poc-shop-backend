---
source: src/modules/wishlist/analytics.ts
generated_at: 2026-12-15T06:35:29.180861+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/analytics.ts

## Purpose
Declares the analytics event names the wishlist module emits: a "save funnel" (items added and removed) with a single exit into the purchase funnel (moved to cart). It also registers those names with the app-wide analytics type system, so the analytics port accepts them as valid events. Naming conventions are documented in `docs/understand/analytics.md#naming`.

## Key elements
- `wishlistAnalyticsEvents`: a `const` object mapping intent keys to event-name strings:
  - `WISHLIST_ITEM_ADDED` → `'wishlist_item_added'`
  - `WISHLIST_ITEM_REMOVED` → `'wishlist_item_removed'`
  - `WISHLIST_MOVED_TO_CART` → `'wishlist_moved_to_cart'`. This is the exit event that ties the save funnel to the purchase funnel.
- Module augmentation of `@infrastructure/observability/analytics`: adds a `wishlist` key to `AnalyticsEventMap`, typed as the union of the values of `wishlistAnalyticsEvents`.

## Relationships
- `src/modules/wishlist/service.ts` is a graph neighbor. This file only defines the event names, so the service is presumably where they are consumed. The file itself does not show that.
- `src/modules/wishlist/tests/unit/analytics.test.ts` and `src/modules/wishlist/tests/integration/service.test.ts` are the neighbor test files covering this module's analytics and service behavior.
- The `@infrastructure/observability/analytics` port is extended through type augmentation. The file contains no runtime import.

## Notes
- The object is `as const`, so the event names are literal types. The augmentation derives its union from the object, which keeps the names and the type map in sync automatically.
- Adding an event name only requires adding a key to `wishlistAnalyticsEvents`. The union updates itself.
- The file has no runtime logic besides the constant. The `declare module` block is type-only.
- The same augmentation pattern is used by modules that declare their own audit actions (the file's doc comment points to `cart/audit.ts` as an example).
