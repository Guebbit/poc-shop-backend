---
source: src/modules/stock-alerts/events.ts
source_sha256: 41310d34d7c39e827d1591e86b73f70ab6b8411087749eda6f0167f273eb54e0
context_sha256: a2830957cdb4b5703e6976500576f0357c248bd461155f4475014c6115f5349d
generated_at: 2026-12-14T14:19:11.926258+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/events.ts

## Purpose
Declares the domain event names emitted by the stock-alerts module. The header comment says the events are declared in `./asyncapi.domain-events.yaml`. This file gives emitters and listeners one shared constant for each event name, so they don't each spell the string themselves.

## Key elements
- `STOCK_ALERT_SENT`: the constant `'stock_alert.sent'`. It uses `satisfies DomainEventName`, so the compiler checks it against the kernel's event-name type.

## Relationships
- `src/kernel/events.ts`: provides the `DomainEventName` type, imported as a type only, which the constant is checked against.
- The other neighbors are `index.ts`, `service.ts` and the integration tests (`sent-event-outbox.test.ts`, `stock-alerts.test.ts`, `draft-language-never-leaks.test.ts`). This file's content doesn't show how they use it. By the doc comment's intent, they are the likely emitters and listeners that import the constant.

## Notes
- `satisfies` keeps the literal type `'stock_alert.sent'` rather than widening it to `DomainEventName`, while still validating the value.
- The event must be registered in the `DomainEventName` type and in the AsyncAPI YAML for the type check to pass and the declaration to stay in sync. This file doesn't show how either is defined.
