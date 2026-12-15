---
source: src/modules/orders/services/announce.ts
source_sha256: 34380f86c12626ad367871f82328bab69cebe8ddf0c4b639349600c8e7b9965a
context_sha256: 965cfc577d5880d4db8f6843c7cb1aa7398786c368bae3a907dde28ec73c3753
generated_at: 2026-12-15T06:21:15.049005+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/announce.ts

## Purpose
Builds the order events that go through the transactional outbox. Each order status write passes one of these announcements to `announceInTransaction`, so the event row commits together with the write or not at all. The file holds only small pure factory functions, one per event type.

## Key elements
- `statusChangedEvent(orderId, from, to)` builds an `order.status_changed` announcement with payload `{ orderId, from, to }`.
- `createdEvent(orderId)` builds an `order.created` announcement with payload `{ orderId }`.
- `statusOverriddenEvent(orderId, from, to, at)` builds an `order.status_overridden` announcement. Its payload is `{ orderId, from, to, at, mode: 'status' }`, where `at` is serialised with `toISOString()`.
- `billingCorrectedEvent(orderId)` builds an `order.billing_corrected` announcement with payload `{ orderId }`.

Every factory returns an `OutboxAnnouncement<...>` typed by its event-name constant, and every one sets `aggregateId` to the `orderId`.

## Relationships
- `../events` supplies the event-name constants `ORDER_CREATED`, `ORDER_STATUS_CHANGED`, `ORDER_STATUS_OVERRIDDEN` and `ORDER_BILLING_CORRECTED`.
- `@kernel/outbox` (`src/kernel/outbox.ts`) supplies the `OutboxAnnouncement` type. The file imports it as a type only.
- `@types` (`src/types/index.ts`) supplies the `OrderStatus` type.
- The sibling services `place.ts`, `override.ts` and `billing.ts` are graph neighbors. Going by the event names and the module doc, they are the likely callers. `place.ts` would use the created and status-changed events, `override.ts` the overridden event, and `billing.ts` the billing-corrected event. The file itself doesn't show these call sites.

## Notes
- Using the order id as `aggregateId` for every event keeps per-order ordering across `created`, `status_changed` and `canceled`. No `canceled` factory is defined in this file.
- The override event is meant to be written beside its `order.status_changed` event. Its doc says `delivery` uses it to bring shipments in step at the override's own instant, hence the `at` field.
- See `docs/understand/outbox.md#using-it` for how the outbox is used.
