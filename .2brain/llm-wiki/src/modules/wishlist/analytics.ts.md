---
source: src/modules/wishlist/analytics.ts
generated_at: 2026-12-19T12:28:05.478479+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/analytics.ts

## Purpose
Declares the analytics event names the wishlist module emits: a "save" funnel (add/remove) with one exit event that links into the purchase funnel. It also registers those names with the app-wide analytics type system, so the analytics port accepts them as valid event names.

## Key elements
- `wishlistAnalyticsEvents`: a `const` object (`as const`) mapping intent keys to event-name strings:
  - `WISHLIST_ITEM_ADDED` → `'wishlist_item_added'`
  - `WISHLIST_ITEM_REMOVED` → `'wishlist_item_removed'`
  - `WISHLIST_MOVED_TO_CART` → `'wishlist_moved_to_cart'`. This is the exit event that ties the save funnel to the purchase funnel.
- Module augmentation of `@infrastructure/observability/analytics`: adds a `wishlist` key to `AnalyticsEventMap`. Its type is the union of the values of `wishlistAnalyticsEvents`.

## Relationships
- `src/modules/wishlist/service.ts`: the wishlist service is the likely consumer of these event names. This is inferred from its graph link, since the file itself contains no callers.
- `src/modules/wishlist/tests/unit/analytics.test.ts` and `src/modules/wishlist/tests/integration/service.test.ts`: test files linked to this module. They presumably cover the event definitions and the service's emission of them.
- `@infrastructure/observability/analytics`: the analytics port whose `AnalyticsEventMap` this file extends.

## Notes
- The file has no runtime logic beyond the constant. The `declare module` block only affects types.
- New events need an entry in the constant. They then become part of the `wishlist` union automatically.
- The header notes this is the same augmentation pattern a module uses for its own audit actions, citing `cart/audit.ts`.
- Naming conventions are documented in `docs/understand/analytics.md#naming`.
