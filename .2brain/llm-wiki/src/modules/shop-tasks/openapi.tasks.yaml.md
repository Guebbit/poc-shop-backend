---
source: src/modules/shop-tasks/openapi.tasks.yaml
source_sha256: c6c34041ccc4958b5ff211862f7afff0692de79ea7aaf090ce1f838a4a85065c
context_sha256: 5722d624fa12066f6138181336b0ffaf357b3da08d6f4f3e6c32a8cca63b3d4c
generated_at: 2026-12-19T12:09:38.490570+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/openapi.tasks.yaml

## Purpose
An OpenAPI 3.1.0 fragment (`shop-tasks — tasks extension`, version `0.1.0`) that adds the shop's values to the tasks contract. It lists the kinds of to-do the shop opens by itself, the records those to-dos can link to, and the categories a buyer's contact message can name. It keeps these values out of the core `tasks` module, so projects without a shop don't carry them.

## Key elements
The file's only content is an `x-extends` block. It has three enum extensions:

- **`TaskKind`** adds 12 values: `account_review`, `manual_refund_owed`, `refund_refused`, `amount_mismatch`, `dispute`, `dispute_awaiting_bank`, `refund_reversed`, `paid_without_hold`, `consent_due`, `refund_unrecorded`, `return_refund_short`, `tax_rate_missing`.
- **`TaskLinkType`** adds 7 values: `order`, `payment`, `refund`, `dispute`, `fulfillment_order`, `return`, `tax_class`.
- **`TaskCategory`** adds 4 values: `order`, `cancellation`, `return`, `payment`.

## Relationships
- **`src/modules/tasks/openapi.yaml`** is the base contract. Per the file's header comment, each list here is appended to the enum of the same name in that file. The base file declares `x-enum-from` next to its own values. `tasks` never names the shop values, so without a shop it keeps only `contact` and `export_failed` for `TaskKind`.

## Notes
- This file is not a standalone API description. It has no paths or schemas, only `x-extends` entries that add to enums defined elsewhere.
- The enum names (`TaskKind`, `TaskLinkType`, `TaskCategory`) must match the enums in the base contract.
- The header comment refers to the extension mechanism under the heading "extending another module's contract" in a build doc on contract fragmentation. The comment's path for that doc does not exist in this repository. The fragment tooling is probably in `scripts/contracts/fragments.ts`.
