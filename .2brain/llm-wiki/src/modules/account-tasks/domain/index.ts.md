---
source: src/modules/account-tasks/domain/index.ts
source_sha256: 9de599acd653cb5fed7b8b6a50c85287abbdcd7418be8105233294f6192f4568
context_sha256: aeb7e373dddd4d028fa19b76b2fd73a09f6d692208d610bd9be06048208dd89f
generated_at: 2026-12-19T11:11:08.047752+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account-tasks/domain/index.ts

## Purpose
Barrel file for the account-tasks domain layer. It re-exports the public surface of `./openings`, which models what a failed export opens, as pure data. The module doc comment points to `docs/understand/domain-layer.md#_1-the-folder`.

## Key elements
- `exportFailedOpening`: re-exported from `./openings`.
- `AccountOpening`: type-only re-export from `./openings`.

## Relationships
- `src/modules/account-tasks/domain/openings.ts`: the only source file this barrel re-exports from. The implementation lives there.
- `src/modules/account-tasks/index.ts`: a module-level neighbor in the graph. The file content doesn't show how it uses this barrel.
- `src/modules/account-tasks/services/tasks.ts`: a neighbor in the graph. It is presumably a consumer of the domain exports, but the file content doesn't confirm that.
- `src/modules/account-tasks/tests/unit/openings.test.ts`: a unit test neighbor for the openings code that this barrel exposes.

## Notes
- The file has no logic of its own. Changes to the domain's public API happen by editing the export list here.
- `AccountOpening` is exported with `type`, so it is erased at compile time and adds no runtime export.
