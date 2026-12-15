---
source: src/modules/wishlist/analytics.ts
generated_at: 2026-12-14T15:02:49.690323+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/analytics.ts

## Purpose
Defines the analytics event names the wishlist module emits and registers them with the app-wide analytics port's type system. The events form a save funnel with a single exit into the purchase funnel. The file contains no runtime logic beyond a constant object of names.

## Key elements
- `wishlistAnalyticsEvents`: a `const` object mapping intent keys to event-name strings:
  - `WISHLIST_ITEM_ADDED` → `'wishlist_item_added'`
  - `WISHLIST_ITEM_REMOVED` → `'wishlist_item_removed'`
  - `WISHLIST_MOVED_TO_CART` → `'wishlist_moved_to_cart'`. This is the exit event that ties the save funnel to the purchase funnel.
- Module augmentation of `@infrastructure/observability/analytics`: adds a `wishlist` key to `AnalyticsEventMap`. Its type is the union of the values of `wishlistAnalyticsEvents`.

## Relationships
- `src/modules/wishlist/service.ts`: the file's neighbor in the module, so presumably where these events are emitted. The file itself shows no call sites.
- `src/modules/wishlist/tests/unit/analytics.test.ts` and `src/modules/wishlist/tests/integration/service.test.ts`: test neighbors that cover this file and the service. The file doesn't show what they assert.

## Notes
- Because of `as const` and the `keyof`/indexed-access type, adding a key to `wishlistAnalyticsEvents` automatically widens the `wishlist` entry in `AnalyticsEventMap`.
- The `declare module` block only has type-level effect. It makes the event names valid in the analytics port's app-wide union.
- The file's header comment says this follows the same augmentation pattern that `cart/audit.ts` uses for audit actions, and points to `docs/understand/analytics.md#naming` for naming guidance.
