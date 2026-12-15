---
source: src/modules/returns/module.ts
source_sha256: e56216addf5024f1dbc7bf86802e6a388c7351a38502b7ceda6b5ac68c316128
context_sha256: 829098d1b73a22fce5580c9a994ccaecfce90871b70602c572e846fae73f5d4d
generated_at: 2026-12-14T14:02:02.412910+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/module.ts

## Purpose
Manifest entry for the `returns` module (customer returns and the EU withdrawal button). It declares everything the kernel needs to wire the module in: routes, jobs, config, rate limits, public webhook events, event subscriptions, personal-data export, locales, templates and a dev scenario. It is the default export and must satisfy `AppModule`.

## Key elements
- **`publicEvents`**: maps domain events to webhook payloads.
  - `RETURN_REQUESTED` becomes `return.requested`. It carries `returnId`, `orderId`, `reason` and `requestedAt`, plus `statedVia` when present.
  - `RETURN_RECEIVED` becomes `return.received`. It carries `returnId` and `orderId`.
  - `RETURN_CLOSED` becomes `return.closed`. It carries `returnId`, `orderId`, `refundAmount` and `currency`, plus `remedy` when present.
  - `RETURN_DECIDED` has no public event.
- **Default export** (`name: 'returns'`) with these fields:
  - `mounts`: the router at `/returns`.
  - `jobs`: `returnsJobs`.
  - `config`: `[returnsConfig.slice]`.
  - `rateLimits`: `returnsRateLimits`.
  - `subscribe`: registers the domain-event listeners (see Relationships).
  - `staffReadPurposes`: maps the `ADMIN_RETURN_VIEWED` audit action to the purpose "handling your return".
  - `personalData`: one `returns` section with only a `collect` hook, which calls `collectPersonalData(subject.userId)`. There is no `erase` hook.
  - `locales` and `templates`: the `locales` and `templates` directories next to the file.
  - `scenario`: `{ shop: ['return.requested', 'return.requestedSecond'] }`. These are two defective-goods requests, each on its own order delivered today, so a journey can approve one and decline the other. The ids are return ids.

## Relationships
- **`./routes`**: supplies the `router` mounted at `/returns`.
- **`./jobs`, `./config`, `./rate-limits`**: provide the jobs, the config slice and the rate-limit budgets.
- **`./audit`**: its `returnsAuditActions` export supplies the `ADMIN_RETURN_VIEWED` key for the staff-read purpose.
- **`./events`**: supplies the `RETURN_REQUESTED`, `RETURN_RECEIVED`, `RETURN_CLOSED` and `RETURN_DECIDED` constants. They are imported directly, not through this module's barrel.
- **`./services/close`**: `closeReturn` runs when a `PAYMENT_REFUNDED` event carries a `returnId`.
- **`./services` (`returnService`)**: `mailReturnRequested`, `mailReturnDecided` and `mailReturnClosed` are subscribed to the matching return events.
- **`./services/personal-data`**: `collectPersonalData` backs the export section.
- **`src/kernel/registry.ts`**: provides the `AppModule` and `PublicEventTarget` types. The `webhooks` module projects `publicEvents` through the registry's `resolvePublicEvents`, so it never imports this module by name.
- **`src/kernel/events.ts`**: provides `onDomainEvent` and `DomainEventMap`, which types the payloads.
- **`src/modules/payments/index.ts`**: provides `PAYMENT_REFUNDED`.
- **`src/modules/payments/module.ts`**: the header says this module depends on `payments` to pay the customer back and to hear a refund land.
- **`src/modules/orders/openapi.yaml` and the cancel-remainder integration test**: neither is referenced in this file's code.

## Notes
- The header names these dependencies:
  - `orders`, for lines, owner, status and the cancel that a pre-dispatch withdrawal becomes.
  - `inventory`, to restock received goods.
  - `payments`, for refunds.
  - `delivery`, for the return address and the delivery a withdrawal refunds.
  - `orders` knows nothing of this module, so the dependency arrow only points this way.
- Returns are keyed by `orderId`, not `userId`. That is why there is no `erase` hook for account erasure.
- Closing a return is the same conditional move whether the `PAYMENT_REFUNDED` listener or the request that received the goods gets there first. A refund can arrive later, when the payment sweep completes one the provider first refused.
- The `PAYMENT_REFUNDED` listener returns `undefined` when there is no `returnId`, so it ignores refunds unrelated to returns.
