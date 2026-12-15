---
source: src/modules/tasks/authorization-roles.yaml
source_sha256: 8eb526f6a3b3712fe6c841f1ce63b0544eae0b0a87f7aba9dd891a7e1616de23
context_sha256: 14554e7f8452136dc311913482d8d655caba42c7ad1589857277b2dc06be1558
generated_at: 2026-12-14T14:21:24.573409+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/authorization-roles.yaml

## Purpose
Declares which permissions each role holds from the `tasks` module. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. The file's header points to `docs/understand/authorization-model.md` for the broader authorization model.

## Key elements
A single top-level `grants` map, keyed by role, with a list of permission names for each role:

- `manager`: `TaskDisplay`
- `support`: `TaskDisplay`, `TaskManagement`
- `admin`: `TaskDisplay`, `TaskManagement`

`TaskDisplay` is held by all three roles. `TaskManagement` is held only by `support` and `admin`.

## Relationships
- `src/modules/tasks/authorization.yaml` is the neighboring authorization file in the same module. The content of this file doesn't show how the two are linked, so check that file for where `TaskDisplay` and `TaskManagement` are defined.

## Notes
- The header says the merged file is generated, so edit this source and re-run `npm run regenerate` rather than editing the generated file.
- The header describes "each role and audience", but only roles (`manager`, `support`, `admin`) appear in this file.
