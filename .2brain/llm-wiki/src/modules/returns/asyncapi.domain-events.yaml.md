---
source: src/modules/returns/asyncapi.domain-events.yaml
source_sha256: 7d1d20de31b951fe5ab7dc66dbf8c47c2608f6b21732003fbd4fd16cc620d24a
context_sha256: 2d225e213942600b6050607cb1f4b6e22b94a8214a8c1c123bf2062300ea6282
generated_at: 2026-12-14T13:58:29.685734+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a full document) declaring the domain events the returns module emits. Per its header comment, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml` and is backend-only. It documents each event's channel, operation and payload schema.

## Key elements
Each event has a channel, a `send` operation, a message and a payload schema. All channels use `x-transport: outbox`.

- **`return.requested`** (`domainReturnRequested`, `ReturnRequestedDomainEvent`): a return was opened. It is either a withdrawal (born approved, or born closed if it reached the order before dispatch) or a request awaiting staff. Payload requires `returnId`, `orderId`, `orderNumber`, `reason` (`ReturnReason`) and `requestedAt`. `statedVia` is optional and set only for withdrawals.
- **`return.decided`** (`domainReturnDecided`): staff approved or declined a request. It is written together with the decision, so the customer's mail goes out exactly when a decision stood. Payload: `returnId`, `orderId` and `decision` (`approved` or `declined`).
- **`return.received`** (`domainReturnReceived`): the goods arrived and went back on sale. It is written with one `restock` movement per line, in the same transaction as the status move. Payload: `returnId` and `orderId`.
- **`return.closed`** (`domainReturnClosed`): the return is finished because the money went back, or there was none to return. It fires when the refund settles, either straight away or later when the payment sweep completes it. Payload requires `returnId`, `orderId`, `refundAmount` (string) and `currency`. `remedy` (`ReturnRemedy`) is optional.
- **`return.closed_by_hand`** (`domainReturnClosedByHand`): staff closed a received return manually after checking the money themselves. It exists so `tasks` can clear the to-do that asked staff to check. Payload: `returnId` and `orderId`.

All payload schemas set `additionalProperties: false`.

## Relationships
- Sibling of `src/modules/payments/asyncapi.domain-events.yaml`. Both appear to be per-module fragments of the same shared `domain-events` contract.
- `src/modules/returns/asyncapi.webhooks.yaml` is the returns module's other AsyncAPI file. This file covers internal outbox events only.

## Notes
- `ReturnReason` and `ReturnRemedy` are referenced via `#/components/schemas/...` but are not defined in this file. They must come from the merged document.
- `return.closed_by_hand` is deliberately not `return.closed`. No money moved and the buyer is not mailed.
- Outbox delivery is at-least-once. The `closed_by_hand` description says listeners should dedupe on `meta.eventId`.
- A withdrawal before dispatch fires `return.closed` at birth, right after `return.requested`. The order's own cancel carries the refund.
- The `return.decided` channel description is cut off after "Internal —" in the source.
- `requestedAt` is when the buyer asked or stated it (ISO), not when the shop recorded it.
