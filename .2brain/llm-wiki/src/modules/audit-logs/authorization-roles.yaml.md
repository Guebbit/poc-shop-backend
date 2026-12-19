---
source: src/modules/audit-logs/authorization-roles.yaml
source_sha256: e62634b7e4b4b45a0fbb651b78ab15588ccd62d5f1df58c632a46bd4f76901a9
context_sha256: 6d2b526cb40b9d1c483b348be6d94f2f599b389f36e34a27c9f242ddddd9e4c7
generated_at: 2026-12-19T11:20:57.230273+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/authorization-roles.yaml

## Purpose
Declares which authorization grants the audit-logs module gives to each role. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. Background is in `docs/understand/authorization-model.md`.

## Key elements
- `grants`: top-level map from role or audience name to a list of grants.
- `grants.admin`: holds a single grant, `AuditDisplay`.

## Relationships
- `src/modules/audit-logs/authorization.yaml`: sits in the same module. It is the likely source of the `AuditDisplay` grant name, but this file doesn't show that.
- `src/modules/api-keys/authorization-roles.yaml`: the api-keys module's counterpart. It appears to follow the same role-to-grants format, and its entries are presumably merged into the same generated file.

## Notes
- The generated file is the merge target. Edit this source file and re-run `npm run regenerate` rather than editing the generated output.
- Only `admin` has a grant here. No other role or audience gets audit-log access from this module.
