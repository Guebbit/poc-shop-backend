---
source: shared/contracts/asyncapi.domain-events.yaml
source_sha256: abccfeff5cba4535499de42579494cf1d4dee59caeaba3b28497b8199738d65b
context_sha256: 9dbbdcdcf0f631c9af44f9bc3f7a2817b57a49bae0184aa1c3cab06eb28758ed
generated_at: 2026-12-14T10:36:39.021528+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/asyncapi.domain-events.yaml

## Purpose
AsyncAPI 3.0.0 contract for domain events that belong to no module. Currently it declares only the outbox's own `outbox.event_dead`. Every other event is declared by its emitting module in `src/modules/<module>/asyncapi.domain-events.yaml`, and the bundler merges those into this section. It is backend-only: it never reaches the public AsyncAPI document the paired frontend receives, because a domain event is not a promise to an API client (webhook events are).

## Key elements
- **Channel `domain.outbox.event_dead`**: `address: outbox.event_dead`, `x-transport: in-process`. It fires when an outbox row runs out of attempts and is parked as `dead`. A subscriber may use it to notify administrators.
- **Operation `domainOutboxEventDead`**: `action: send`. The relay emits it once per row, after the row's last failed attempt.
- **Message `OutboxEventDeadDomainEvent`**: titled "Outbox row parked as dead".
- **Schema `OutboxEventDeadDomainEventPayload`**: an object with required string fields `eventId` (the dead row's id), `eventName` (the stored event's name) and `aggregateId` (what the event was about). It sets `additionalProperties: false`.

## Relationships
- **`shared/contracts/asyncapi.root.yaml`**: the file's header says the bundler merges per-module events into this section. This file is the section that the root bundle assembles.
- **`shared/contracts/spectral.asyncapi.modules.yaml`**: the Spectral ruleset for the module AsyncAPI files. That is presumably where the naming and transport conventions below are linted. The file content does not show the rules.
- **`shared/cases/outbox-backoff.cases.yaml`**: shares the outbox retry and dead-row domain. The file content does not show how the two connect.

## Notes
- **`x-transport`** is either `outbox` or `in-process`. `outbox` events are stored as outbox rows and dispatched by the relay. The dispatch validates the stored payload against the schema before any handler runs. `in-process` events use a plain `emitDomainEvent` and are never stored.
- `outbox.event_dead` is deliberately in-process. An outbox row about the outbox could itself die and loop.
- **Naming**: channel `domain.<event>`, `address` is the event's own name, message `<Pascal>DomainEvent`, payload `<Pascal>DomainEventPayload`, operation `domain<Pascal>`.
- Payloads are meant to be tolerant readers. The generator drops unknown fields rather than refusing them, so a producer adding a field during a rolling deploy does not strand rows already written. The schema also declares `additionalProperties: false`, which is the strict form of the shape.
- There are no `servers`. The transport is described per channel through `x-transport`.
