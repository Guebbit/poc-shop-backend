---
source: src/modules/shop-tasks/module.ts
source_sha256: 087482cf322c583df349795e9824cfb930d21e9842ede6f7049fd38f6ba07db6
context_sha256: d16822a89b6025b0d09b4bb2d0b36b2098c14cf528a65c0c2f9d90300c0f5b86
generated_at: 2026-12-19T12:09:11.862534+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/module.ts

## Purpose
Manifest entry for the `shop-tasks` module, the shop's side of the helpdesk. It subscribes to domain events from other modules and, for each, opens or clears a to-do (via `tasks`), writes a buyer message or staff work notice (via `notifications`), or does both. It also runs the staff digest. It owns no collection: `tasks` and `notifications` do the writing and auditing. Its one route, `GET /shop-tasks/summary`, counts open work for the staff navigation badges.

## Key elements
- **Default export** (`satisfies AppModule`): the module manifest. It sets:
  - `name: 'shop-tasks'`
  - `mounts`: the router from `./routes` at `/shop-tasks`
  - `config`: `shopTasksConfig.slice`
  - `jobs`: `shopTasksJobs`, the digest jobs
  - `personalData: 'none'`
  - `locales`: `./locales`
  - `templates`: `./templates`
- **`subscribe()`**: registers `onDomainEvent` listeners that map events to `shopTasksService` handlers. It has two groups:
  - **To-dos**: an opening event and the event that ends it. Examples are refund owed by hand, failed, reversed, refunded or canceled, amount mismatch, disputes, orphaned holds, tax-rate missing or added, order canceled, shipped, and fulfillment order canceled or delayed.
  - **Notices**: a buyer message or staff work notice. Examples are cart lines removed, wishlist items removed, cart merge refused, stock alert sent, fulfillment hold noticed, shipment lost, purchase hold placed, review flagged or cleared, and return requested.
- **`onRegistered()`**: registers an outcome-unknown sink with the idempotency middleware. The sink calls `shopTasksService.tellOutcomeUnknown(facts)` fire-and-forget, so staff are told when a do-not-retry key's outcome is unknown.

## Relationships
- **`@kernel/registry`**: supplies the `AppModule` type that the manifest must satisfy.
- **`@kernel/events`**: supplies `onDomainEvent`, used for every subscription.
- **`idempotency` middleware**: `registerOutcomeUnknownSink` is called from `onRegistered`.
- **`cart`, `delivery`, `inventory`, `orders`, `payments`**: the event constants are imported from each module's `index.ts`. Event constants also come from `returns`, `stock-alerts`, `tax-rules` and `wishlist`.
- **`./services`, `./routes`, `./jobs`, `./config`**: the local files that supply the handlers, router, jobs and config slice.
- **`tasks` and `notifications`**: not imported here. They perform the writes, and their OpenAPI/AsyncAPI contracts are extended by this module's fragments.

## Notes
- Nothing imports this module. Producers don't depend on it, so removing it just leaves the events without a listener.
- `onRegistered` installs the sink only once the module is known to be enabled, not at import time and not in `app.ts`.
- `PAYMENT_REFUNDED` and `PAYMENT_REFUND_CANCELED` share `onRefundClosed`. `PAYMENT_DISPUTE_OPENED` and `PAYMENT_DISPUTE_UPDATED` share `onDispute`.
- `onFulfillmentOrderDelayed` is a single handler that does both the to-do and the buyer message, in order.
