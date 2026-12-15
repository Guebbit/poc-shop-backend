---
source: src/infrastructure/observability/audit-changes.ts
source_sha256: 8a102d010bb2e9f3492eeb50858a85f6ece82d807fe64eee7db9797fa35d1117
context_sha256: 68e25521d590eeb037b4d14b15a0773e17ab9b3cc89f5b3d63ef38e32abdfc1b
generated_at: 2026-12-14T11:08:24.559874+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/audit-changes.ts

## Purpose
Builds the field-level diff that an `*.updated` audit row carries in its `metadata`. It is pure: it compares a stored record with the change-set about to be applied and records nothing about who or when. Because the audit collection is append-only and never scrubbed on erasure, each audited field is placed in one of two lists. Non-personal fields are recorded with values, and personal or secret fields are recorded by name only.

## Key elements
- `FieldChange`: `{ from?, to? }`. An unset side is an absent key.
- `fieldChange(from, to)`: builds a `FieldChange` and omits any side that is `null` or `undefined`, because responses never carry `null`.
- `AuditChanges`: the result shape. `changes?` maps field to `FieldChange` for valued fields. `changedFields?` lists the names of named fields that moved. Each half is absent when empty.
- `AuditedFields<TKey>`: the per-entity config.
  - `valued`: non-personal fields, recorded as `{ from, to }`.
  - `named`: free text, personal data and secrets, recorded by name only.
- `differs(before, after)`: compares `JSON.stringify(x ?? null)` for both values, so unset and `null` count as equal.
- `auditChanges(before, data, fields)`: returns the audited fields the update actually moves. A field counts as moved when `data[field] !== undefined` and `differs` is true. It returns `{}` when nothing audited moved.

## Relationships
- The services in `delivery/tracking`, `inventory/admin`, `locales/entries`, `locales/languages`, `notes/crud`, `orders/crud`, `products/crud` and `webhooks/subscriptions` are neighbors in the dependency graph. They are the natural callers: each would supply its stored record, change-set and `AuditedFields` list to produce audit `metadata`.
- `src/modules/users/services/audit-changes.ts` is a sibling in the users module that shares this concern.
- `tests/unit/infrastructure/observability/audit-changes.test.ts` is the unit test for this file.

## Notes
- **Allowlist:** a field in neither list is not audited at all. A new field stays invisible until someone chooses `valued` or `named`. This is the privacy decision.
- **Call order:** call `auditChanges` before the change-set is assigned onto `before`. A hydrated document is updated in place, so the old value is lost once it is assigned.
- **Absent vs `null`:** an absent key in `data` leaves the field alone. `null` clears it, and that counts as a change if the stored value was set.
- **Comparison limits:** `differs` uses JSON string comparison, so it is sensitive to key order in nested objects.
