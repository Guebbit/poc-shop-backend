---
source: src/modules/notes/authorization.yaml
source_sha256: a26b7919e330028a58b71177ac24981d6eb7b369a37ef08e3e62fe4de9a5d1c8
context_sha256: f12c497cb86499283b8669b6a122c66c457cf3b7c843df733dd7b1186406ef51
generated_at: 2026-12-19T11:35:29.574586+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/authorization.yaml

## Purpose
Declares the permission rules and role-assignable rule sets for the `notes` module. It defines what actions exist on the `Note` subject and bundles them into named sets that roles can grant. The header comment says the rules and sets are removed along with the module if this file is deleted.

## Key elements
- **`rules`**: six rules, all with `subject: Note`, `module: notes`, `scope: tenant`, `credential: false`.
  - `read`, `update` and `delete` carry the condition `userId: $caller.id`, so they apply only to the caller's own notes. The condition is applied to the query.
  - `create` has no condition. It lets a caller write a new note of their own.
  - `display` has no condition. It reads every note, whoever owns it.
  - `admin` has no condition. It edits or removes any note, whoever owns it.
- **`sets`**: named bundles of rules, referenced as `action:Subject`.
  - `NoteAuthoring`: `read`, `create`, `update` and `delete`, all on `Note`. These are the caller's own notes. The description says it is staff-only, since a visitor authors no site content.
  - `NoteDisplay`: `display:Note`. It reads every note.
  - `NoteManagement`: `display:Note` and `admin:Note`. It reads, edits and removes every note.

## Relationships
- `authorization-roles.yaml` is a sibling file in the same module. By its name, it is where roles are defined. This file does not reference it, so the link between them is only inferred from the name.
- `openapi.yaml` is the module's API spec. This file does not reference it, so the link between them is only inferred from the name.

## Notes
- The plain actions (`read`, `update`, `delete`) cover only the caller's own rows. `display` and `admin` are the "staff doors" that cross ownership. An admin holds both.
- The `NoteDisplay` description says "edit only one's own", but the set contains only `display:Note`. Editing one's own notes comes from `update:Note` in `NoteAuthoring`, not from this set.
- Updates may move a note through the draft, published and archived states, according to the `update` description.
