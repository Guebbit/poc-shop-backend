---
source: src/modules/notes/tests/spec-world.ts
source_sha256: 3c0da91cbe9e9fca8afab3741e824171880862967ae0da49bcd515c5b7806e39
context_sha256: 14e144c2d6b6519964df5888f927f16588f2dcc890c38568bb8f1493560f6ced
generated_at: 2026-12-19T11:37:13.765039+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/spec-world.ts

## Purpose
Declares what the `notes` module contributes to the shared "spec world" used by the sweeps. It seeds a stored note so that translation paths naming an entity of kind `note` resolve to a real row. `note` is the translatable entity every checkout keeps, so this works whichever shop modules are deployed.

## Key elements
- `specWorld` (exported const, typed `SpecWorldContribution`):
  - `key: 'noteId'`: the name under which the seeded value is stored.
  - `seed(owner)`: calls `createNote({ userId: owner.id })` and resolves to `String(row._id)`. The note belongs to the account the sweep runs as.
  - `pathPrefixes`: `/^\/locales\/translations\//` and `/^\/notes\//`. These are the paths the contribution applies to.
  - `literals: { entityType: 'note' }`: a fixed value for the entity kind that the translation paths name.
  - `personalData: 'notes'`: a personal-data marker. The file doesn't show how it is consumed.

## Relationships
- Imports the `SpecWorldContribution` type from `@tests/spec-world` (`tests/support/spec-world.ts`), which defines the contract this object satisfies.
- Imports `createNote` from `./factories` (`src/modules/notes/tests/factories.ts`) to create the row.

## Notes
- The module doc has a `@see` reference to the "what to clean up by hand" section of a module-removal doc. Removing the module likely means cleaning up this contribution by hand.
- `seed` returns the id as a string, not an ObjectId.
