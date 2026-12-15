---
source: src/modules/tasks/domain/index.ts
source_sha256: 688fc59002b237aeea32e5c30cbd565680f12fb57909ebfe920e1b0173442085
context_sha256: 5632c7d2044f1ced747de0cb320a5c7ab690fc09303172285d0ad6720f0e3370
generated_at: 2026-12-14T14:22:23.746216+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/domain/index.ts

## Purpose
Barrel file for the tasks domain layer. It re-exports the pure rules (lifecycle, actions, ownership, routing, system openings) from one entry point. The domain layer is lint-guaranteed free of Express, Mongoose and every tier. The rules live here rather than inline in the service, so the export, the erasure and the doors all ask the same questions.

## Key elements
All items below are re-exports; this file defines no logic.

- **From `./lifecycle`:**
  - `initialTaskStatus`, `isOpen`, `OPEN_STATUSES`, `openKeyOf`: status and open-state rules.
  - `resolve`, `reopen`, `markSpam`, `clear`: lifecycle transitions.
  - `DUE_SOON_MS`: a due-soon threshold constant.
  - Types: `TaskFacts`, `TaskPatch`, `TaskRefusal`, `Transition`.
- **From `./actions`:** `actionsOf` and the types `ActionFacts`, `TaskActionFlags`.
- **From `./ownership`:** `ownTasksFilter` and the types `OwnerRef`, `OwnTasksFilter`.
- **From `./routing`:** `CONTACT_ROUTE_SET`.
- **From `./system`:** `exportFailedOpening` and the type `SystemOpening`.

## Relationships
- Aggregates `lifecycle.ts`, `actions.ts`, `ownership.ts`, `routing.ts` and `system.ts` (all in `src/modules/tasks/domain/`), and exposes a subset of each one's exports.
- The other neighbors (`src/modules/tasks/index.ts`, `model.ts`, `presenter.ts`, `repository.ts`, the `services/*` files and the system-sources integration test) are in the dependency graph around this barrel. The file itself shows no imports from them, only the re-exports above.

## Notes
- The module doc points to `docs/understand/domain-layer.md#_1-the-folder` for the layer's conventions.
- Not everything in the sibling files is re-exported. Only the names listed above are part of the domain's public surface.
