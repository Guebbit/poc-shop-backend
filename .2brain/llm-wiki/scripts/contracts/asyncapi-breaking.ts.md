---
source: scripts/contracts/asyncapi-breaking.ts
source_sha256: ea41d5d3e05063ad9212840dbd8ed73684b4b46f0fb43321bfcce5ad8aee3e95
context_sha256: 1c021c2bad8c9d02d6e88e950d46d7ba6b8b009829a370cc01da018938278f52
generated_at: 2026-12-14T10:13:27.966893+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/asyncapi-breaking.ts

## Purpose
Holds the classification half of the AsyncAPI breaking-change check: given two dereferenced AsyncAPI documents, it returns the changes a subscriber would feel, minus breaks the maintainers have explicitly acknowledged. It is split out of `check-asyncapi-breaking.ts` so tests can import it without triggering the CLI's top-level git and process-exit flow.

## Key elements
- `breakingChanges(before, after, acknowledged = ACKNOWLEDGED_BREAKS)`: runs `diff` from `@asyncapi/diff` with the local overrides, takes `.breaking()`, and filters out any item whose `path` exactly matches an acknowledged entry. Returns `DiffOutputItem[]`, empty when there are no breaks.
- `AcknowledgedBreak` (exported interface): `{ path, reason }`. `path` is the JSON pointer the diff reports, and `reason` is a one-line statement of what replaced it and who is affected.
- `ACKNOWLEDGED_BREAKS` (module-private): the maintainers' list. It currently holds the US-spelling renames `/operations/webhookOrderCancelled` and `/channels/order.cancelled`.
- `OVERRIDES` (module-private): an `OverrideObject` that classifies add, remove and edit of `/info/version` as non-breaking. Without it, every version bump would fail its own gate.

## Relationships
- `check-asyncapi-breaking.ts` is the CLI that this logic was split from. The header comment says the CLI owns the git and process-exit flow, and this module does the classification.
- `tests/unit/scripts/contracts/asyncapi-breaking.test.ts` is the reason for the split. The `acknowledged` parameter lets a test pass its own list instead of the maintainers' one.

## Notes
- Acknowledgements match the exact JSON pointer only, not prefixes or children.
- Delete an acknowledged entry once the change has reached `origin/main`, because the gate compares against that branch anyway.
- `@asyncapi/diff`'s option is `override` (singular), although its README says `overrides`.
- `.breaking()` is typed as a union of output formats. The code treats a non-array result as no findings, relying on the JSON default being an array.
