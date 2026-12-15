---
source: src/modules/wishlist/tests/unit/analytics.test.ts
source_sha256: 581a7b376a025ae9930c0f1c9b34c5533b991def8467667db86e225d2f9db4d3
context_sha256: 7e9b93e9a7cee89575d8fa5a66ceb61744619dc347519d0544e072dc8289cfeb
generated_at: 2026-12-14T15:06:31.978141+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/tests/unit/analytics.test.ts

## Purpose
Unit test that pins the wishlist module's analytics event vocabulary (`src/modules/wishlist/analytics.ts`) string by string. Constant names may be refactored freely, but the string values are what Umami keys its series on, so silently renaming one would make a dashboard series stop. It uses no mocks and no database.

## Key elements
- **Spelling test** (`spells every event exactly as the dashboards expect`): asserts `wishlistAnalyticsEvents` deep-equals the following map:
  - `WISHLIST_ITEM_ADDED` → `wishlist_item_added`
  - `WISHLIST_ITEM_REMOVED` → `wishlist_item_removed`
  - `WISHLIST_MOVED_TO_CART` → `wishlist_moved_to_cart`
- **Union registration test** (`registers its events in the app-wide union`): assigns `wishlistAnalyticsEvents.WISHLIST_MOVED_TO_CART` to a variable typed `AnalyticsEventMap['wishlist']`, then checks its runtime value.

## Relationships
- Imports `wishlistAnalyticsEvents` from `src/modules/wishlist/analytics.ts`, the module under test.
- Imports the type `AnalyticsEventMap` from `src/infrastructure/observability/analytics/index.ts`. The module's `declare module` augmentation in `analytics.ts` is what adds the `wishlist` key to that map.

## Notes
- The second test's real check happens at type-check time. If the `declare module` augmentation is dropped, `analytics.ts` still compiles on its own, but `emitAnalyticsEvent` rejects every event the module fires at the call sites, not in this module. The runtime `expect` is secondary.
- The type-level approach mirrors the one orders' audit test uses for its own union.
- Adding or renaming an event requires updating the expected map here, which acts as a deliberate guard against accidental dashboard breakage.
- The file header references `docs/understand/analytics.md#naming` for the naming rationale.
