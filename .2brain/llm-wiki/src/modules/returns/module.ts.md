---
source: src/modules/returns/module.ts
source_sha256: e56216addf5024f1dbc7bf86802e6a388c7351a38502b7ceda6b5ac68c316128
context_sha256: c9babfedd3a0e22ee6c81aef71646091f1e547a37d87c9f54a1b9a975600892c
generated_at: 2026-12-19T12:07:08.946318+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/module.ts

## Purpose
Manifest entry for the `returns` module (returns of goods and the EU withdrawal button). It default-exports an `AppModule` that tells the kernel registry what the module contributes: routes, jobs, config, rate limits, public webhook events, event subscriptions, personal-data export, locales/templates, and a demo scenario. The module doc says it depends on `orders`, `inventory`, `payments` and `delivery`, and that `orders` knows nothing of it, so the dependency arrow only points this way.

## Key elements
- **Default export (`satisfies AppModule`)**: the manifest. Its fields are:
  - `name: 'returns'`
  - `mounts`: the router mounted at `/returns`
  - `jobs`: `returnsJobs`
  - `config`: `[returnsConfig.slice]`
  - `rateLimits`: `returnsRateLimits`
  - `publicEvents`
  - `subscribe`
  - `staffReadPurposes`: `ADMIN_RETURN_VIEWED` maps to "handling your return"
  - `personalData`
  - `locales`: the `locales` directory next to the file
  - `templates`: the `templates` directory next to the file
  - `scenario`
- **`publicEvents`**: maps domain events to webhook payloads.
  - `RETURN_REQUESTED` becomes `return.requested`. It carries `returnId`, `orderId`, `reason` and `requestedAt`, plus `statedVia` when present.
  - `RETURN_RECEIVED` becomes `return.received`, with `returnId` and `orderId`.
  - `RETURN_CLOSED` becomes `return.closed`. It carries `returnId`, `orderId`, `refundAmount` and `currency`, plus `remedy` when present.
  - `RETURN_DECIDED` has no public mapping.
- **`subscribe()`**: registers the domain-event listeners.
  - On `PAYMENT_REFUNDED`, it calls `closeReturn(returnId)` when the event carries a `returnId`.
  - It sends the customer mails through `returnService.mailReturnRequested`, `mailReturnDecided` and `mailReturnClosed`. These handle `RETURN_REQUESTED`, `RETURN_DECIDED` and `RETURN_CLOSED`.
- **`personalData`**: one section, `returns`, whose `collect` calls `collectPersonalData(subject.userId)`. It has no `erase` hook.
- **`scenario`**: `shop: ['return.requested', 'return.requestedSecond']`. These are two defective-goods requests awaiting an answer, so a journey can approve one and decline the other. The ids are return ids.

## Relationships
- **`@kernel/registry`**: supplies the `AppModule` and `PublicEventTarget` types. `webhooks` reads `publicEvents` through the registry's `resolvePublicEvents`, so it never imports this module by name.
- **`@kernel/events`**: supplies `onDomainEvent` and `DomainEventMap`, which type the payloads and register the listeners.
- **`@modules/payments`** (barrel `index.ts`): supplies `PAYMENT_REFUNDED`. A refund that pays for a return closes it.
- **`./routes`, `./jobs`, `./config`, `./rate-limits`, `./audit`**: supply the router, jobs, config slice, rate-limit budgets and audit action names that the manifest wires in.
- **`./events`**: supplies the `RETURN_*` event constants. The import is direct, not through this module's own barrel.
- **`./services`, `./services/close`, `./services/personal-data`**: supply `returnService`, `closeReturn` and `collectPersonalData`.
- The tests under `tests/integration/` (`cancel.test.ts`, `cancel-remainder.test.ts`) are listed as neighbors, but this file shows no direct interaction with them.

## Notes
- A return is keyed by `orderId`, not `userId`. That is why there is no `erase` hook; see `src/modules/returns/services/personal-data.ts`.
- Closing a return is the same conditional move whether the `PAYMENT_REFUNDED` listener or the request that received the goods gets there first. The refund can land in the request, or later when the payment sweep completes a refund the provider first refused.
- `./events` is imported directly because of the repo's "Module barrels" convention in `CLAUDE.md`.
- The customer-mail handlers are the `returnService.mailReturn*` methods, which are built from this module's own facts.
- The file's `@see` points to `docs/modules/returns.md#its-neighbourhood`.
