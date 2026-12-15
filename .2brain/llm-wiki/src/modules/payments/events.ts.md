---
source: src/modules/payments/events.ts
generated_at: 2026-12-15T06:25:15.205894+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/events.ts

## Purpose
Central declaration of the domain event names the payments module emits. Each name is exported as a constant so emitters and tests reference the event by identifier, not a string literal. Each constant is checked against the kernel's `DomainEventName` type with `satisfies`. The payload shapes are not defined here. They come from the generated types for `./asyncapi.domain-events.yaml`, exposed through `DomainEventMap`.

## Key elements
- `DisputeEventPayload` is a type alias for `DomainEventMap['payment.dispute_opened']`. Both dispute events use it. It holds the dispute as the provider last reported it, and never the dispute's free text.
- Payment lifecycle constants:
  - `PAYMENT_SUCCEEDED`
  - `PAYMENT_FAILED`
  - `PAYMENT_REFUNDED`
- Refund state constants:
  - `PAYMENT_REFUND_CANCELED`
  - `PAYMENT_REFUND_FAILED`
  - `PAYMENT_REFUND_REVERSED`
- Dispute constants:
  - `PAYMENT_DISPUTE_OPENED`
  - `PAYMENT_DISPUTE_UPDATED`
- Constants for refunds owed or unreconciled:
  - `PAYMENT_REFUND_OWED_AFTER_DISPUTE`
  - `PAYMENT_REFUND_OWED_BY_HAND`
  - `PAYMENT_REFUND_UNRECORDED`
  - `PAYMENT_RETURN_REFUND_SHORT`
- `PAYMENT_AMOUNT_MISMATCH` covers amount mismatches.

## Relationships
- `src/kernel/events.ts` supplies the `DomainEventMap` and `DomainEventName` types. Every constant must match a name that exists there.
- The module doc says `PAYMENT_REFUNDED` (the `payment.refunded` event) comes from `src/modules/payments/services/refunds.ts`. It also says the succeeded and failed events are emitted from `settlePayment` in `./services/settlement`. That file is not in the neighbor list.
- The other services in the neighbor list (`announce.ts`, `disputes.ts`, `external-refunds.ts`, `refund-settlement.ts`, `return-refunds.ts`), `index.ts`, `module.ts` and the integration tests are listed as graph neighbors of this file. This file does not show which constants each one uses.

## Notes
- This file holds no logic. It has only type-level declarations and string constants.
- To add an event, declare it in `asyncapi.domain-events.yaml` first. The `satisfies DomainEventName` check will fail to compile for a name the kernel does not know.
