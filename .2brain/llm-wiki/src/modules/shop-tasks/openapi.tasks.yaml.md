---
source: src/modules/shop-tasks/openapi.tasks.yaml
generated_at: 2026-12-14T14:09:56.969620+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/openapi.tasks.yaml

## Purpose
This file is the shop module's extension to the tasks contract. It adds the shop-specific kinds of to-do the shop opens by itself, the record types those to-dos can link to, and the categories a buyer's contact message can name. It is kept separate so that a project without a shop never sees these values.

## Key elements
- `openapi: 3.1.0` with `info` title "shop-tasks — tasks extension", version `0.1.0`. It declares no paths or schemas of its own.
- `x-extends`: a vendor extension holding lists of values to append to existing enums in the base tasks contract:
  - `TaskKind` adds `account_review`, `manual_refund_owed`, `refund_refused`, `amount_mismatch`, `dispute`, `dispute_awaiting_bank`, `refund_reversed`, `paid_without_hold`, `consent_due`, `refund_unrecorded` and `return_refund_short`.
  - `TaskLinkType` adds `order`, `payment`, `refund`, `dispute`, `fulfillment_order` and `return`.
  - `TaskCategory` adds `order`, `cancellation`, `return` and `payment`.

## Relationships
- **`src/modules/payments/asyncapi.domain-events.yaml`**: it is a graph neighbor, but this file does not reference it. The payment- and refund-themed values (`refund_refused`, `dispute`, `refund_reversed` and others) sit in the same domain as payment events. Any link between the two is not visible here.
- **Base tasks contract**: according to the header comment, each list is appended to the enum of the same name in the tasks module's `openapi.yaml`, which declares `x-enum-from` beside its own values. `tasks` never names the shop values, so without the shop only the base values remain (`contact` and `export_failed` are named as examples). This is a comment-level reference, not a graph neighbor.

## Notes
- Merging is by `x-extends` key name, so the keys must match the enum names in the base contract exactly.
- The same word can appear in several enums (`order`, `return`, `payment` and `dispute` each appear in more than one list), and these are independent value sets.
- The header comment points to background on extending another module's contract. Fragment handling may be implemented in `scripts/contracts/fragments.ts`.
