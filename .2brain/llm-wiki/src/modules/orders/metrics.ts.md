---
source: src/modules/orders/metrics.ts
source_sha256: 3953c1255e5aa5dc75c837e8d4d2ff077741a27e1e2655be53d77ff68a2ade22
context_sha256: 0ad6b705d10e0a606f86af58a6de429e4c9fe386316b21798d6b531199cd7d9e
generated_at: 2026-12-14T13:21:23.107715+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/metrics.ts

## Purpose
Declares the Prometheus domain counters owned by the orders module. The counters live in the module rather than in `infrastructure`, following the convention explained in `src/modules/account/metrics.ts`.

## Key elements
- `orderCreatedTotal`: a `prom-client` `Counter` named `order_created_total` (help text: "Total orders created."). It has no labels and is registered on the shared `metricsRegistry`. It counts admin-created orders.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: supplies `metricsRegistry`, the registry the counter is registered with (`registers: [metricsRegistry]`).
- `src/modules/orders/controllers/post-order.ts`: a graph neighbor of this file. This file does not show how the two interact. The controller presumably imports and increments `orderCreatedTotal`, but that is not visible here.

## Notes
- The counter is deliberately unlabelled. Staff create these orders directly, so there is no user-facing failure mode to distinguish.
- It is kept separate from the `cart` module's `cart_checkout_total`. This stops manual orders from distorting the customer checkout success rate. Don't merge the two or reuse one for the other.
- The help text says "Total orders created", but the doc comment scopes the counter to admin-created orders.
