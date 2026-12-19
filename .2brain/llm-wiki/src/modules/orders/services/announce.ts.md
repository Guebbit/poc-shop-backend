---
source: src/modules/orders/services/announce.ts
source_sha256: 34380f86c12626ad367871f82328bab69cebe8ddf0c4b639349600c8e7b9965a
context_sha256: de4002d70cecc75acabba8cc3eee2838a23cb9e2316fac9f9a69c874b8f0a1ba
generated_at: 2026-12-19T11:44:21.094737+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/announce.ts

## Purpose
Builds the order-domain outbox announcements. Each status write passes one of these to `announceInTransaction`, so the event row commits atomically with the write (per the module doc). The file only constructs typed `OutboxAnnouncement` objects. It does no I/O itself.

## Key elements
- `statusChangedEvent(orderId, from, to)` builds an `ORDER_STATUS_CHANGED` announcement with payload `{ orderId, from, to }`.
- `createdEvent(orderId)` builds an `ORDER_CREATED` announcement with payload `{ orderId }`.
- `statusOverriddenEvent(orderId, from, to, at)` builds an `ORDER_STATUS_OVERRIDDEN` announcement. Its payload is `{ orderId, from, to, at, mode: 'status' }`, where `at` is serialised with `toISOString()`.
- `billingCorrectedEvent(orderId)` builds an `ORDER_BILLING_CORRECTED` announcement with payload `{ orderId }`.

All four set `aggregateId` to the order id.

## Relationships
- **`../events`** supplies the event-name constants (`ORDER_CREATED`, `ORDER_STATUS_CHANGED`, `ORDER_STATUS_OVERRIDDEN`, `ORDER_BILLING_CORRECTED`). These constants also type the returned announcements.
- **`@kernel/outbox`** (`src/kernel/outbox.ts`) supplies the `OutboxAnnouncement` type. The doc comment names `announceInTransaction` as the consumer of these objects. That function is not defined or imported here.
- **`@types`** (`src/types/index.ts`) supplies the `OrderStatus` type.
- **`place.ts`, `status.ts`, `override.ts` and `billing.ts`** sit beside this file in `services/`, and the file's doc comments tie each builder to one of these write paths. Their imports are not visible here, so this page does not confirm which builder each one calls.

## Notes
- Sharing the order id as the aggregate keeps per-order event ordering across `created`, `status_changed` and `canceled`. No `canceled` builder is defined in this file.
- The override announcement is meant to be written beside an `order.status_changed` event. The doc comment says `delivery` uses it to bring its shipments in step at the override's own instant.
- See `docs/understand/outbox.md#using-it` for usage.
