---
source: src/modules/tasks/domain/index.ts
source_sha256: f891fdda2a10b836abdaee7f670a5527dd7990ca8daea18c6e48c4b9b9a9c6fe
context_sha256: 5632c7d2044f1ced747de0cb320a5c7ab690fc09303172285d0ad6720f0e3370
generated_at: 2026-12-19T12:14:00.330040+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/domain/index.ts

## Purpose
Barrel file for the tasks module's domain layer. It re-exports the pure rules (lifecycle, actions, ownership, routing, system openings) so the rest of the module imports them from one place. Per its header, the layer has no Express, Mongoose or tier dependencies. Keeping the lifecycle, route sets and ownership rule here means the export, the erasure and the doors all ask the same questions.

## Key elements
All items are re-exports. The file defines no logic of its own.

- **From `./lifecycle`:**
  - Transitions: `clear`, `markSpam`, `reopen`, `resolve`
  - Status helpers: `initialTaskStatus`, `isOpen`, `openKeyOf`
  - Constants: `OPEN_STATUSES`, `DUE_SOON_MS`
  - Types: `TaskFacts`, `TaskPatch`, `TaskRefusal`, `Transition`
- **From `./actions`:** `actionsOf`, plus the types `ActionFacts` and `TaskActionFlags`.
- **From `./ownership`:** `ownTasksFilter`, plus the types `OwnerRef` and `OwnTasksFilter`.
- **From `./routing`:** `CONTACT_ROUTE_SET`.
- **From `./system`:** the type `SystemOpening` (type-only).

## Relationships
- **Re-export sources:** `lifecycle.ts`, `actions.ts`, `ownership.ts`, `routing.ts` and `system.ts` are the files whose exports it gathers.
- **Consumers:** the file's role as the domain entry point and its position in the dependency graph suggest the rest of the module imports through it. That includes `src/modules/tasks/index.ts`, `model.ts`, `presenter.ts`, `repository.ts`, and the `services/` files `contact`, `personal-data`, `read`, `system` and `workflow`. The integration test `src/modules/tasks/tests/integration/system-sources.test.ts` is also a graph neighbor. The file content doesn't show which of these import which symbols.

## Notes
- The module is documented in `docs/understand/domain-layer.md` (section `_1-the-folder`).
- `SystemOpening` is exported as a type only, so it has no runtime value.
- The domain-layer purity rules are enforced by lint, per the header comment.
