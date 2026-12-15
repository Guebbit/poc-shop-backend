---
source: src/modules/notes/services/present.ts
source_sha256: 175b801ec28ebeefe76b55bb04fb4f14c09a44a50cd3d3741cbdb0ba1bf334a7
context_sha256: a2a493e59b8078f990929fdef86939b4c8b1b501c12efcddac31c775ec0481b9
generated_at: 2026-12-14T13:03:48.306155+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/services/present.ts

## Purpose
Turns a stored note document into the contract's `Note` wire shape. It offers two presentations: one for a signed-in caller, with the actions that caller may perform on the note, and one for the public read, where every action is false. It queries no other module.

## Key elements
- `presentForCaller(document, context)`: calls `presentNote` with the actions from `actionsForRows(context)`. The row passed in is `{ userId: String(document.userId), status: document.status }`.
- `presentPublic(document)`: calls `presentNote` with `noteActionsFor(document.status, NO_KEYS)`.
- `NO_KEYS` (private): `{ update: false, delete: false }`. These are the keys a stranger holds on a note.

## Relationships
- `../presenter` supplies `presentNote`, which builds the `Note` from the document and an actions object.
- `../domain` supplies `noteActionsFor`, which `presentPublic` uses to derive the actions from the status and the keys.
- `./actions` supplies `actionsForRows`, which `presentForCaller` calls with the `CallerContext` to compute that caller's actions for a row.
- `../model` supplies the `NoteDocument` type.
- `@types` supplies the `CallerContext` and `Note` types.

## Notes
- `userId` is converted with `String(...)` before it goes to `actionsForRows`.
- In the public path the actions come from the domain's `noteActionsFor` with all keys false. They are not hard-coded, so the note's status can still affect the result.
- The module doc points to `docs/understand/layers.md#example-from-this-repo`.
