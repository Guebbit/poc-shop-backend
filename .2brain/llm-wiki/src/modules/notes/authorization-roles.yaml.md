---
source: src/modules/notes/authorization-roles.yaml
source_sha256: f2115aa14ca1877e1509d37186c26e662f833f8cd52e0e195f1413c69218ec96
context_sha256: df16cb5823e2090f85e364cdb253ac8effe40f5ae9aaefb2902e9214ceec875b
generated_at: 2026-12-14T12:57:44.618097+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/authorization-roles.yaml

## Purpose
Declares which permission groups each role holds from the notes module. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The file header points to `docs/understand/authorization-model.md` for background.

## Key elements
A single top-level `grants` map, keyed by role, with each role listing the permission names it holds:

- `manager`: `NoteAuthoring`
- `support`: `NoteAuthoring`
- `editor`: `NoteAuthoring`
- `moderator`: `NoteAuthoring` and `NoteDisplay`
- `admin`: `NoteAuthoring` and `NoteManagement`

## Relationships
- `src/modules/notes/authorization.yaml` is the neighboring module file. This file's grants refer to names like `NoteAuthoring`, `NoteDisplay` and `NoteManagement`. That file is the likely place those names are defined, but its contents aren't shown here, so that is unconfirmed.

## Notes
- The file header says its contents are merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. Edit grants here and re-run that command rather than editing the generated output.
- A comment on `moderator` says `NoteDisplay` lets moderators read other people's notes but never edit them. It calls this the demo's read-only persona.
- Only `moderator` holds `NoteDisplay`, and only `admin` holds `NoteManagement`.
