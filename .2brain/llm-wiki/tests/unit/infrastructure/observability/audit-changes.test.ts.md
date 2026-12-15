---
source: tests/unit/infrastructure/observability/audit-changes.test.ts
source_sha256: fad399eabe23437b7508e4d8dcffb83c5f65a097386162083684c18a7bf72650
context_sha256: 25028f4e4d9c01956d55f2a3eeff2bf3a857ed2c3ef5d3b3fbac26a8ad1c3476
generated_at: 2026-12-14T16:27:25.271670+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/observability/audit-changes.test.ts

## Purpose
Unit tests for `auditChanges` and `fieldChange` from `@infrastructure/observability/audit-changes`. They pin down what an `*.updated` audit row records about the fields an update changed. Valued fields are recorded as `{ from, to }`, and named fields are recorded by name only.

## Key elements
- **`FIELDS`**: the shared field spec for the tests: `valued: ['count', 'labels']` and `named: ['note']`.
- **`describe('auditChanges')`**: tests `auditChanges(before, patch, FIELDS)`:
  - A moved valued field gives `{ changes: { field: { from, to } } }`.
  - A moved named field gives `{ changedFields: ['note'] }`. The value never appears in the serialized result.
  - Fields that are omitted from the patch or sent unchanged give `{}`.
  - Lists are compared with order mattering, so `['a','b']` to `['b','a']` counts as a change.
  - An unset field and `null` are treated alike. Unset to `null` gives `{}`, and a set named field to `null` gives `changedFields`.
  - A valued field that was unset before has only `to` (no `from`), and one cleared to `null` has only `from` (no `to`). Neither side is ever `null`.
- **`describe('fieldChange')`**: tests `fieldChange(from, to)`:
  - Both sides are kept when set, including falsy values (`0`, `false`).
  - A `null` or `undefined` side is dropped, so `(undefined, null)` gives `{}`.

## Relationships
Tests only `src/infrastructure/observability/audit-changes.ts`, importing `auditChanges` and `fieldChange` through the `@infrastructure` alias. It uses no mocks, so the tests check the real implementation.

## Notes
- The `as const` field spec means the test fixtures must match the `valued` and `named` field names.
- The privacy guarantee for named fields is checked with `JSON.stringify(result)` not containing the original text.
