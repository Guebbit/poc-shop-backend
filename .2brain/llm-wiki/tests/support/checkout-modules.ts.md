---
source: tests/support/checkout-modules.ts
source_sha256: 82d3f1a3ec4057db5e518e667d74c2f40ce7ed0236f5ea2503896f46e00b45dc
context_sha256: 459682a73dbacb3f698977c641a7d6bbb29ddffa5a46cdca447755fa55fe2225
generated_at: 2026-12-14T15:58:26.580618+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/checkout-modules.ts

## Purpose
A test helper that registers the standard set of application modules needed by checkout-flow tests, so each suite doesn't have to list them individually. It wraps the kernel's `registerModules` with a fixed module list plus optional extras.

## Key elements
- `registerCheckoutModules(extra: AppModule[] = []): void` — calls `registerModules` with, in order: `accountModule`, `deliveryModule`, `productsModule`, `usersModule`, `inventoryModule`, `ordersModule`, `cartModule`, followed by any `extra` modules.

## Relationships
- Calls `registerModules` and uses the `AppModule` type from `src/kernel/registry.ts`.
- Imports the default exports of `src/modules/account/module.ts`, `src/modules/cart/module.ts` and `src/modules/delivery/module.ts`. It also imports the inventory, orders, products and users modules.
- The cart integration tests under `src/modules/cart/tests/integration/` (backorder, checkout-interleavings, checkout-stock-moved, line-availability, merge, preorder, product-removal-protects-orders, product-restored-meanwhile, service, stock-flag, stock) are its neighbors in the graph. They are the checkout-flow suites this helper is intended for.

## Notes
- `paymentsModule` is deliberately excluded. Only tests that exercise payment code should pass it via `extra`, so other suites don't register payment subscriptions they never assert on.
- `extra` modules are appended after the fixed set, so they register last.
