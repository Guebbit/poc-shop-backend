---
source: src/modules/shop-tasks/openapi.tasks.yaml
generated_at: 2026-12-15T06:30:29.365816+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/openapi.tasks.yaml

## Purpose
This is the shop module's extension to the tasks contract. It lists the task kinds the shop opens on its own, the record types those tasks can link to, and the categories a buyer's contact message can use. It is a fragment, not a standalone API. It declares no paths or schemas, only `x-extends` lists.

## Key elements
- `openapi: 3.1.0` and `info` (title "shop-tasks — tasks extension", version `0.1.0`) identify the fragment.
- `x-extends.TaskKind` adds these kinds:
  - `account_review`
  - `manual_refund_owed`
  - `refund_refused`
  - `amount_mismatch`
  - `dispute`
  - `dispute_awaiting_bank`
  - `refund_reversed`
  - `paid_without_hold`
  - `consent_due`
  - `refund_unrecorded`
  - `return_refund_short`
- `x-extends.TaskLinkType` adds these link types: `order`, `payment`, `refund`, `dispute`, `fulfillment_order`, `return`.
- `x-extends.TaskCategory` adds these categories: `order`, `cancellation`, `return`, `payment`.

## Relationships
- The payments module's `src/modules/payments/asyncapi.domain-events.yaml` is a graph neighbor. Several kinds and link types here (refunds, disputes, payments, amount mismatches) match payment concepts. The file content shows no explicit reference to it.

## Notes
- Each list under `x-extends` is appended to the enum of the same name in the base tasks contract (`../tasks/openapi.yaml`, which declares `x-enum-from` beside its own values). The names `TaskKind`, `TaskLinkType` and `TaskCategory` must match those enums.
- The base `tasks` contract never names this file. Without the shop, it keeps only `contact` and `export_failed`.
- The lists only append values. Adding a kind here does not change the `tasks` module.
- The file header points to `docs/build/contract-fragmentation.md#extending-another-modules-contract` for the extension mechanism.
