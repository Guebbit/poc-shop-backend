---
source: src/modules/cart/analytics.ts
source_sha256: db94647d71750613137c70d61c7be33b80c819b689fcf1c474e782d7b5fef9e2
context_sha256: 10bb38032c4f9d987d9d558d6795a54a0da5483e3186060a150ef07bbe616fbd
generated_at: 2026-12-14T12:17:21.982323+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/analytics.ts

## Purpose
Declares the analytics event names the cart module emits, and registers them into the analytics port's app-wide event-name union. Checkout events live here rather than in `orders` because `POST /cart/checkout` is the endpoint that reports them. A name belongs to the code that emits it.

## Key elements
- `cartAnalyticsEvents`: a `const` object mapping intent keys to event-name strings.
  - Cart events: `CART_VIEWED` (`cart_viewed`), `CART_ITEM_ADDED` (`cart_item_added`), `CART_ITEM_UPDATED` (`cart_item_updated`), `CART_ITEM_REMOVED` (`cart_item_removed`), `CART_CLEARED` (`cart_cleared`).
  - `CART_REORDERED` (`cart_reordered`): fired by `POST /cart/reorder`. It is a cart event rather than an orders event because the order is only read and the cart is what changes.
  - Checkout events: `CHECKOUT_COMPLETED` (`checkout_completed`) and `CHECKOUT_FAILED` (`checkout_failed`).
- Module augmentation of `AnalyticsEventMap` in `@infrastructure/observability/analytics`: adds a `cart` key whose type is the union of all `cartAnalyticsEvents` values.

## Relationships
- `src/modules/cart/services/checkout.ts`, `src/modules/cart/services/items.ts` and `src/modules/cart/services/reorder.ts` are the cart services that correspond to the checkout, item and reorder events defined here. They are the likely emitters of these names.
- The integration tests `src/modules/cart/tests/integration/analytics-consent.test.ts` and `src/modules/cart/tests/integration/item-analytics.test.ts` cover analytics behavior. `src/modules/cart/tests/integration/merge-atomic.test.ts` and `src/modules/cart/tests/integration/merge-effects.test.ts` cover cart merge behavior and its effects. The file content doesn't show how any of them use these names.
- The augmentation extends the analytics port in `@infrastructure/observability/analytics`.

## Notes
- The file uses the same augmentation pattern as `./audit.ts` for audit actions, so each module owns its own names and the catalogue grows with the modules.
- `as const` keeps the values as string literals, so the registered `cart` type is a precise union of event names, not `string`.
- Naming rules are documented in `docs/understand/analytics.md#naming`. Follow them when adding events.
