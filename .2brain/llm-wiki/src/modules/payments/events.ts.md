---
source: src/modules/payments/events.ts
source_sha256: 3874f1a9a6608c4c3117ebc88f5fd00db545ad232e471cb4c68f010694bf9285
context_sha256: 58336b59c565e5579bdcb66339ed7578ae2a4c43ca44f8107339e6cf103a6440
generated_at: 2026-12-19T11:53:44.082896+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/events.ts

## Purpose
Central declaration of the domain event names the payments module emits. Each event is declared in `./asyncapi.domain-events.yaml`. This file exports typed string constants for them, so emitters and subscribers don't use raw string literals. It also exports one shared payload type for the dispute events.

## Key elements
- `DisputeEventPayload`: type alias for `DomainEventMap['payment.dispute_opened']`. Both dispute events carry it. It holds the dispute as the provider last reported it, never its free text.
- Payment lifecycle constants: `PAYMENT_SUCCEEDED` and `PAYMENT_FAILED`.
- Refund constants: `PAYMENT_REFUNDED`, `PAYMENT_REFUND_CANCELED`, `PAYMENT_REFUND_FAILED`, `PAYMENT_REFUND_REVERSED`, `PAYMENT_REFUND_UNRECORDED`, `PAYMENT_RETURN_REFUND_SHORT`.
- Dispute constants: `PAYMENT_DISPUTE_OPENED`, `PAYMENT_DISPUTE_UPDATED`.
- Constants that look like manual-follow-up or anomaly signals, going by their names: `PAYMENT_REFUND_OWED_AFTER_DISPUTE`, `PAYMENT_REFUND_OWED_BY_HAND`, `PAYMENT_AMOUNT_MISMATCH`.

Every constant is a string literal (for example `'payment.succeeded'`) checked with `satisfies DomainEventName`.

## Relationships
- `src/kernel/events.ts`: supplies the `DomainEventMap` and `DomainEventName` types. `satisfies DomainEventName` makes a name that isn't a registered kernel event a compile error.
- `src/modules/payments/services/settlement.ts`: per the module doc, `settlePayment` there is the one place a payment is reconciled, and it emits the succeeded and failed events.
- `src/modules/payments/services/refunds.ts`: per the module doc, it emits the refunded event.
- Other services (`announce`, `disputes`, `external-refunds`, `refund-settlement`, `return-refunds`) and the integration tests for announce, cancel-redelivery, canceled, disputes and external-refunds are graph neighbors. They presumably import these constants. The file itself does not show this.
- `index.ts` and `module.ts` are also graph neighbors. This file does not show how they use it.

## Notes
- The `satisfies` clause keeps each constant's literal type while still checking it against the kernel's event-name union.
- The constants are not derived from the AsyncAPI YAML. Each one's doc comment points to its channel in `asyncapi.domain-events.yaml`, and the types in `@kernel/events` are the compile-time check.
