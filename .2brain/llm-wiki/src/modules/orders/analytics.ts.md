---
source: src/modules/orders/analytics.ts
source_sha256: da7fddf981090ecd15b4e10bbc83897ee5590f2cd1489adb46791a3251f6b8cb
context_sha256: 4e60232f13c2b4ba10234b57b0150e27ca2eb3221a7a9531c3d702a261bf9ac8
generated_at: 2026-12-14T13:17:03.108841+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/analytics.ts

## Purpose
Declares the analytics event names the orders module emits, covering the order record's own lifecycle. It also registers those names into the analytics port's app-wide event-name union, so emitted events are type-checked. `CHECKOUT_*` events live in the cart module instead, because `POST /cart/checkout` reports them. The file follows the same pattern as `./audit.ts` does for audit actions.

## Key elements
- `ordersAnalyticsEvents`: a `const` object mapping intent keys to snake_case event-name strings:
  - `ORDER_CREATED` → `'order_created'`
  - `ORDER_CANCELED` → `'order_canceled'`
  - `ORDER_RESERVATION_EXPIRED` → `'order_reservation_expired'`
  - `ORDERS_VIEWED` → `'orders_viewed'`
- Module augmentation of `AnalyticsEventMap` in `@infrastructure/observability/analytics`. It adds an `orders` entry typed as the union of the values of `ordersAnalyticsEvents`.

## Relationships
The file imports nothing and has no runtime logic. Its only link to other code is the type augmentation of the analytics port. The neighbors are the likely consumers of these names:
- `src/modules/orders/services/crud.ts`, `src/modules/orders/services/read.ts` and `src/modules/orders/services/cancel.ts` are the order services, so they presumably emit the create, view and cancel events.
- `src/modules/orders/tests/integration/cancel.test.ts` and `src/modules/orders/tests/integration/erase-cancels-unpaid.test.ts` exercise cancellation flows. The cancel flows are where `ORDER_CANCELED` and `ORDER_RESERVATION_EXPIRED` would matter.

The file content doesn't show which events each neighbor uses.

## Notes
- `ORDER_RESERVATION_EXPIRED` is deliberately separate from `ORDER_CANCELED`. An unpaid reservation timing out ends an order the same way a customer's cancel does. For a funnel, though, a cancel is a choice, while an expiry is an abandonment nobody confirmed. This is the same shape as `checkout_completed`/`checkout_failed`. See `docs/understand/analytics.md#an-outcome-is-a-different-event-not-a-property`.
- The `as const` object keeps the values as string literals, which the augmented type relies on.
- Naming conventions are documented in `docs/understand/analytics.md#naming`.
