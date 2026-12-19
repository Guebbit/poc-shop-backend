---
source: src/modules/tax-rules/asyncapi.domain-events.yaml
source_sha256: b56adc3ca3f628c334aa50f88ad9546d1efabece92e3c4ba7cd52442e68c7c2a
context_sha256: 55751ddf00db585a28f7f97a62c634a879e4321f2bae847570e97d44f77be6ca
generated_at: 2026-12-19T12:16:50.443196+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment declaring the domain events the `tax-rules` module emits. It is not a standalone document. Per its header comment, it is merged into the `domain-events` section of the shared domain-events contract and is backend-only.

## Key elements
- **Channel `domain.tax_rate.added`** (address `tax_rate.added`, `x-transport: outbox`): published when a VAT rate entry is written, whatever day it starts. It is written through the transactional outbox in the entry's own transaction.
- **Operation `domainTaxRateAdded`**: `action: send` on that channel, summary "A VAT rate entry was added."
- **Message `TaxRateAddedDomainEvent`** (title "Tax rate added"): its payload is `TaxRateAddedDomainEventPayload`.
- **Schema `TaxRateAddedDomainEventPayload`**: an object with one required `taxClass` string, described as "the class that has a rate to charge now". `additionalProperties: false`.

## Relationships
- `src/modules/shop-tasks/openapi.yaml`: the channel description says `shop-tasks` consumes this event to close the tax class's missing-rate to-do. That is the only link visible in this file. The file does not say how the consumer is wired up.

## Notes
- The event fires for any added rate entry, including one that starts in the future. If the entry starts later and the class still has no rate in force, the next refused sale opens the to-do again.
- The payload is strict (`additionalProperties: false`), so adding fields requires a schema change.
- The `$ref`s such as `#/components/messages/...` only resolve once the fragment is merged into the shared document.
