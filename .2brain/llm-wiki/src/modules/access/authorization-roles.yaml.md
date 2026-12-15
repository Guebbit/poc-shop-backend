---
source: src/modules/access/authorization-roles.yaml
source_sha256: 0de63b4dbfc76943766dce2c2cdbf17ba48afa357152f714b8b704b9f2e5ad05
context_sha256: 720e720be3f92d9accb00b15b2a742a893955124d6fc23c006cf32d8340781cc
generated_at: 2026-12-14T11:22:20.151498+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/authorization-roles.yaml

## Purpose
Declares what each role and audience holds from the access module. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The authorization model is documented in `docs/understand/authorization-model.md`.

## Key elements
- `grants`: top-level map from a role or audience name to the list of items it holds from this module.
- `grants.admin`: currently lists a single entry, `RoleManagement`.

## Relationships
- `shared/rules/authorization-roles.generated.yaml`: the merge target. It is produced by `npm run regenerate`, and this file is one of its inputs.
- `src/modules/access/authorization.yaml`: a sibling file in the same module. The header comment doesn't describe how the two interact.

## Notes
- Edit this file, not the generated output. The generated file is overwritten by `npm run regenerate`.
- The file only covers what this module contributes. Other modules may contribute their own grants to the merged file.
