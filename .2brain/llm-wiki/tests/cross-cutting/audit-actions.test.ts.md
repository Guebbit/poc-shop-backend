---
source: tests/cross-cutting/audit-actions.test.ts
source_sha256: 42248f68f443e2337a62304d135739c79538b331ee8865ace55317fcdcd43d06
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T15:22:31.792299+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/audit-actions.test.ts

## Purpose
A cross-module test that checks the audit action vocabulary structurally. Each module owns its own actions in `src/modules/<name>/audit.ts`, and `infrastructure` holds only three app-level ones. A single list of every action string would have to name every domain, which is the coupling the module split removes. The test instead discovers the `audit.ts` files and asserts two properties: the sweep finds files, and no action string is claimed by two modules.

## Key elements
- `listAuditFiles()` reads `MODULES_ROOT` and returns `{ module, file }` for each module directory that contains an `audit.ts`. Files are discovered, not listed.
- `readActions(file)` imports the module for real, not by parsing it. It finds the exported const by shape (an object whose values are all strings), because the export name differs per module (`accountAuditActions`, `cartAuditActions`, …). It returns `{}` if none is found.
- Test `finds an audit vocabulary in every module that emits one` is a canary. It asserts that `MODULES_ROOT` has entries, that at least one `audit.ts` is found, and that every found file exports at least one action.
- Test `never lets two modules claim the same action string` records the owning module of each action in a `Map`. It collects collisions as `"<action>" claimed by both X and Y` and expects the list to be empty.

## Relationships
- Imports `MODULES_ROOT` from `@tests/paths`, which maps to `tests/support/paths.ts`. That is the only source of the modules directory location.

## Notes
- Uniqueness matters because two modules choosing the same string (e.g. `order.updated`) type-checks, since the union collapses the duplicate. The audit trail then cannot show which domain acted.
- The test deliberately does not assert the dotted-name format (`noun.noun`, lower snake_case, 2-4 segments). ESLint enforces it for `audit.ts` files (`eslint.config.ts`). The `rules.yaml` and core `security.*` actions are shape-checked by their schemas when `regenerate` runs.
- The canary deliberately avoids a numeric floor on module count, since that would go stale as domains are added or removed. It checks against the disk instead.
- A module that fails to import fails the test rather than silently contributing nothing.
- The test uses `describe`/`it`/`expect` as globals, with no import from a test framework.
