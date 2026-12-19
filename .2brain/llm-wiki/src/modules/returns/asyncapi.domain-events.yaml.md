---
source: src/modules/returns/asyncapi.domain-events.yaml
source_sha256: 7d1d20de31b951fe5ab7dc66dbf8c47c2608f6b21732003fbd4fd16cc620d24a
context_sha256: b90aea2e875575b366a0595ac07ac7a9405c3950eeb3b1d089819e6b0f082c42
generated_at: 2026-12-19T12:06:11.789459+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment declaring the domain events the returns module emits. Per its header, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml`, is backend-only, and is not a standalone document.

## Key elements
- **Channels** (all `x-transport: outbox`, each with one message):
  - `domain.return.requested` (address `return.requested`): a return was opened. This is either a withdrawal, born approved or born closed, or a request awaiting staff.
  - `domain.return.decided` (`return.decided`): staff approved or declined a request. Per its description, it is written with the decision so the customer's mail goes out exactly when a decision stood. The description is cut off after "Internal —".
  - `domain.return.received` (`return.received`): the goods arrived and went back on sale, with one `restock` movement per line in the same transaction as the status move.
  - `domain.return.closed` (`return.closed`): the return is finished because the money went back or there was none to return. It fires when the refund settles, either straight away or later when the payment sweep completes it. A withdrawal before dispatch fires it at birth, right after `return.requested`.
  - `domain.return.closed_by_hand` (`return.closed_by_hand`): staff closed a received return by hand after checking the money themselves.
- **Operations**: `domainReturnRequested`, `domainReturnDecided`, `domainReturnReceived`, `domainReturnClosed` and `domainReturnClosedByHand`. All use `action: send` and point at their channel and message. Each has a short `summary`.
- **Messages** (`components.messages`): one `*DomainEvent` message per channel, each with a title and a payload `$ref`.
- **Payload schemas** (`components.schemas`, all `additionalProperties: false`):
  - `ReturnRequestedDomainEventPayload` requires `returnId`, `orderId`, `orderNumber`, `reason` and `requestedAt`. `statedVia` is optional and set only for withdrawals. `requestedAt` is when the buyer asked or stated it, not when the shop recorded it.
  - `ReturnDecidedDomainEventPayload` requires `returnId`, `orderId` and `decision` (`approved` or `declined`).
  - `ReturnReceivedDomainEventPayload` and `ReturnClosedByHandDomainEventPayload` carry only `returnId` and `orderId`.
  - `ReturnClosedDomainEventPayload` requires `returnId`, `orderId`, `refundAmount` (string) and `currency`. `remedy` is optional.

## Relationships
- `src/modules/returns/asyncapi.webhooks.yaml` is the sibling fragment in the same module. This file covers internal outbox domain events. Nothing in this file references the webhooks file directly.
- The `$ref`s to `ReturnReason` and `ReturnRemedy` are not defined here, so they must resolve elsewhere in the merged document.

## Notes
- `return.closed_by_hand` is deliberately not `return.closed`. No money moves and the buyer is not mailed. It only lets `tasks` clear the to-do that asked staff to check.
- The outbox is at-least-once, so listeners should dedupe on `meta.eventId`. The file states this for `closed_by_hand`, and the same transport applies to every channel.
- `refundAmount` is typed as a string, not a number.
