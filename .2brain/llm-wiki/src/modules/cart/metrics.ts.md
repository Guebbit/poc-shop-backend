---
source: src/modules/cart/metrics.ts
source_sha256: cd016e927272dad6a5352c786250854f3302dead6a1e1c5aa9c33e26c6f51b2b
context_sha256: b6ddfb24ee30975e0e71f7f31db1d0b5d9f800c1df3032645ff187c8d8df6c33
generated_at: 2026-12-14T12:18:49.965591+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/metrics.ts

## Purpose
Declares the Prometheus counters owned by the cart module. The metrics live in the module rather than in `infrastructure`. The file's header points to `src/modules/account/metrics.ts` for the reasoning.

## Key elements
- `cartCheckoutTotal`: a `prom-client` `Counter` named `cart_checkout_total` that counts checkout (cart → order) attempts.
  - It has one label, `status`, which records the outcome.
  - `labelNames` is declared `as const`, so `inc({ status })` is type-checked against the literal label names instead of accepting any string key.
  - It is registered on the shared `metricsRegistry`.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: supplies `metricsRegistry`, the registry that `cartCheckoutTotal` is registered on through `registers: [metricsRegistry]`.
- `src/modules/cart/controllers/post-checkout.ts`: listed as a graph neighbor of this file. The file itself does not show how the two interact.

## Notes
- The code comment calls this the most revenue-critical counter in the app. A rising failure ratio means money is not being taken, and it should trigger a page, not just a dashboard glance.
- The name follows the Prometheus convention `<domain>_<subject>_total` for counters.
- The file does not define the possible `status` values. Check the code that increments the counter for them.
