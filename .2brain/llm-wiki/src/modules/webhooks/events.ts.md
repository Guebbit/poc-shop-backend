---
source: src/modules/webhooks/events.ts
source_sha256: 4ab5295e52883c225fa09211e24ba5ffd790992d862b68240c2ef6f7c88929bd
context_sha256: e94b776e294151ca820ccdcccc821c604978e4f6e398a08481d7932b6c1e4d13
generated_at: 2026-12-14T14:52:49.709825+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/events.ts

## Purpose
Declares the domain event names the webhooks module emits. These events are declared in `./asyncapi.domain-events.yaml` and are internal facts for sibling modules. They are never deliveries to a webhook subscriber.

## Key elements
- `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED`: a string constant with the value `'webhook.subscription_auto_disabled'`. It corresponds to the channel of the same name in `asyncapi.domain-events.yaml`. It uses `satisfies DomainEventName`, so the compiler checks the value against the kernel's event-name type.

## Relationships
- `src/kernel/events.ts`: this file imports the `DomainEventName` type from `@kernel/events`, which is the type the constant is checked against.

## Notes
- The event name is declared in `asyncapi.domain-events.yaml` as well as in this file. Keep the two in sync.
- Because the constant uses `satisfies` rather than a type annotation, it keeps its literal string type.
