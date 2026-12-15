---
source: src/modules/notes/tests/spec-world.ts
source_sha256: 3c0da91cbe9e9fca8afab3741e824171880862967ae0da49bcd515c5b7806e39
context_sha256: 14e144c2d6b6519964df5888f927f16588f2dcc890c38568bb8f1493560f6ced
generated_at: 2026-12-14T13:06:08.278562+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/spec-world.ts

## Purpose
Declares what the `notes` module contributes to the shared "spec world" used by the sweeps. It seeds a stored note, so translation paths that name an entity of kind `note` resolve to a real row. `note` is the translatable entity every checkout keeps, so this works whichever shop modules are deployed.

## Key elements
- `specWorld` (exported, typed `SpecWorldContribution`): the module's contribution object, with these fields:
  - `key: 'noteId'`: the name under which the seeded id is stored in the world.
  - `seed(owner)`: calls `createNote({ userId: owner.id })` and returns the new row's `_id` as a string. The note belongs to the account the sweep runs as.
  - `pathPrefixes`: `/^\/locales\/translations\//` and `/^\/notes\//`. These are the paths the contribution applies to.
  - `literals: { entityType: 'note' }`: a fixed value for the entity-kind parameter in translation paths.
  - `personalData: 'notes'`: a label for the personal data this entity holds. The file doesn't show how it is consumed.

## Relationships
- Imports the `SpecWorldContribution` type from `@tests/spec-world` (`tests/support/spec-world.ts`), which defines the contribution contract.
- Imports `createNote` from `./factories` (`src/modules/notes/tests/factories.ts`) to create the row.

## Notes
- The module header has a `@see` pointer to `docs/understand/modules-template.md`, in the section anchored `#what-to-clean-up-by-hand`.
