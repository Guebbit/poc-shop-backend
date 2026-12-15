---
source: src/modules/notes/authorization.yaml
source_sha256: a26b7919e330028a58b71177ac24981d6eb7b369a37ef08e3e62fe4de9a5d1c8
context_sha256: 206037f656840a5d3b41c81d7caf27a39850442dc8acfaadd410aacb7aa36927
generated_at: 2026-12-14T12:57:50.597798+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `notes` module's `Note` subject. Rules define individual permissions (action on a subject), and sets bundle those rules under named groups. Per the file's comment, deleting this file along with the module removes its rules and sets too.

## Key elements
- **`rules`**: six rules, all with `subject: Note`, `module: notes`, `scope: tenant`, `credential: false`:
  - `read`: the caller's own notes, drafts included. Condition `userId: $caller.id`.
  - `create`: write a new note of one's own. No condition.
  - `update`: edit the caller's own notes and move them through draft, published and archived. Condition `userId: $caller.id`.
  - `delete`: remove the caller's own notes. Condition `userId: $caller.id`.
  - `display`: read every note, whoever owns it. No condition (staff door).
  - `admin`: edit or remove any note, whoever owns it. No condition (staff door).
- **`sets`**: named bundles that reference rules as `action:Subject`:
  - `NoteAuthoring`: `read`, `create`, `update`, `delete`. The description marks it staff-only, since a visitor authors no site content.
  - `NoteDisplay`: `display`. The description says it reads every note and edits only one's own.
  - `NoteManagement`: `display` and `admin`. It reads, edits and removes every note.

## Relationships
- The neighbor `src/modules/notes/authorization-roles.yaml` sits next to this file in the same module. Nothing in this file's content references it. The rule and set names defined here (such as `NoteAuthoring`) are what a roles file would refer to.

## Notes
- The plain actions (`read`, `update`, `delete`) are the caller's own rows. The `$caller.id` condition is applied to the query.
- `display` and `admin` are the staff doors. They carry no condition, so they reach every row. An admin holds both.
- `NoteDisplay` contains only the `display` rule. Its "edit only one's own" wording is not backed by any `update` rule in the set.
