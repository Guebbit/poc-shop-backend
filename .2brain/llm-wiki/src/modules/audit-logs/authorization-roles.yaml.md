---
source: src/modules/audit-logs/authorization-roles.yaml
source_sha256: e62634b7e4b4b45a0fbb651b78ab15588ccd62d5f1df58c632a46bd4f76901a9
context_sha256: 7d91c2e8dba202f160d65a7afb304295b815c8a5af8fe9053e6d7805bfc68db9
generated_at: 2026-12-14T12:12:40.531642+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/authorization-roles.yaml

## Purpose
Declares which permissions the audit-logs module grants to each role and audience. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. Background is in `docs/understand/authorization-model.md`.

## Key elements
- `grants`: top-level map of role name to a list of permissions the role holds from this module.
- `grants.admin`: currently contains one entry, `AuditDisplay`.

## Relationships
- `shared/rules/authorization-roles.generated.yaml`: the merge target. It is generated output, so the grants defined here end up in it.
- `src/modules/audit-logs/authorization.yaml`: sits next to this file in the same module. The visible content doesn't show how the two interact.

## Notes
- Edit this file, not the generated file. Changes to the generated file would be overwritten the next time `npm run regenerate` runs.
- Only `admin` has a grant here.
