---
source: src/modules/zammad/index.ts
source_sha256: 371e770a090752efa7d56cb84a1a1edaf8d199ffcc2be1441ef56fa31928f983
context_sha256: adf60205df736837c6605826f52a43f9512e3c7ef6063efc0f3a1b95b7305fcd
generated_at: 2026-12-14T15:07:48.812360+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/index.ts

## Purpose
Public barrel for the Zammad module. It re-exports the single symbol the rest of the codebase is meant to use, `zammadService`. The module comment says nothing else depends on it: it installs a port in `tasks` and listens to an event, so sibling modules have nothing to import.

## Key elements
- `zammadService`: re-exported from `./services`. It is the module's only export, and the ops scripts call it.

## Relationships
- `src/modules/zammad/services/index.ts`: the source of the `zammadService` re-export.
- `scripts/ops/zammad-setup.ts` and `scripts/ops/zammad-replay-erasures.ts`: ops scripts. The module comment names them as the consumers of the exported service.
- `tests/integration/zammad-erasure.test.ts`: an integration test linked to this module in the dependency graph.

## Notes
- Don't add exports here for other modules to import. The file's stated design is that the module integrates through a `tasks` port and an event listener, not through imports.
- The comment points to `docs/modules/zammad.md#its-neighbourhood` for more detail.
