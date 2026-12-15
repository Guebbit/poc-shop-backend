---
source: src/modules/shop-tasks/module.ts
source_sha256: ebf9d0c79a2f2ffc15172a2fb584309f7a204af8eea2b8f742e0c4ae3d79c5e7
context_sha256: 60f56325d430cefe37e82c32b40e367b8a8398fcdd0740bb413a008e994d9936
generated_at: 2026-12-14T14:09:22.431253+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/module.ts

## Purpose
Manifest entry (`AppModule`) for the `shop-tasks` module, the shop's side of the helpdesk. It subscribes to domain events from other modules and, for each one, opens or clears a to-do (via `tasks`), writes a buyer message or staff work notice (via `notifications`), or does both. It also runs the staff digest and serves one route, `GET /shop-tasks/summary`, which counts open work for the staff navigation badges. The module has no collection of its own.

## Key elements
- **Default export** (`satisfies AppModule`): declares `name: 'shop-tasks'`, a mount at `/shop-tasks` using `router`, `config: [shopTasksConfig.slice]`, `jobs: shopTasksJobs`, `onRegistered`, `personalData: 'none'`, `subscribe`, and the `locales` and `templates` directories (resolved from `__dirname`).
- **`subscribe()`**: wires `onDomainEvent(EVENT, shopTasksService.handler)` for each event, in two groups:
  - *To-dos*: refund events (owed by hand, failed, reversed, refunded, canceled, unrecorded, owed after dispute, return refund short), amount mismatch, return closed by hand, dispute opened/updated, orphaned hold, order canceled, shipment shipped, fulfillment order canceled and delayed.
  - *Notices*: cart lines removed, wishlist items removed, cart merge refused, stock alert sent, fulfillment-order hold noticed, shipment lost, purchase hold placed, review flagged and cleared, return requested.
- **`onRegistered()`**: registers a sink with `registerOutcomeUnknownSink` that calls `shopTasksService.tellOutcomeUnknown(facts)`. The call is fire-and-forget (`void`), so the 409 response never waits on it.

## Relationships
- `@kernel/registry`: supplies the `AppModule` type that the manifest must satisfy.
- `@kernel/events`: supplies `onDomainEvent`, used for every subscription.
- `@infrastructure/http/middlewares/idempotency`: supplies `registerOutcomeUnknownSink`, which reports a do-not-retry key whose outcome is unknown.
- Event constants are imported from `@modules/cart`, `delivery`, `inventory`, `orders`, `payments`, `returns`, `stock-alerts` and `wishlist`. This module only listens to those producers.
- `./config` supplies the config slice, `./jobs` the digest jobs, `./routes` the router, and `./services` all event handlers and `tellOutcomeUnknown`.
- `module.yaml` is a neighbor, but this file does not reference it directly.
- `src/modules/payments/module.ts`, `src/modules/products/module.ts` and `src/modules/returns/module.ts` are neighbors, but this file does not import them.

## Notes
- No producer imports this module. Deleting it leaves the shop's events with no listener.
- `onRegistered` installs the sink only once the module is known to be enabled, not at import time or in `app.ts` (the same approach as `audit-logs`).
- `personalData: 'none'` because the module writes through `tasks` and `notifications`, which export and erase their own rows.
- Some handlers are shared: `onRefundClosed` handles both `PAYMENT_REFUNDED` and `PAYMENT_REFUND_CANCELED`, and `onDispute` handles both dispute opened and updated.
- `onFulfillmentOrderDelayed` produces both a to-do and a buyer message, and runs the two in order within one handler.
- Contract fragments (`openapi.tasks.yaml`, `openapi.notifications.yaml`, `asyncapi.notifications.yaml`) extend the `tasks` and `notifications` contracts. Per the module doc, further detail is in `docs/modules/shop-tasks-todos.md#its-neighbourhood`.
