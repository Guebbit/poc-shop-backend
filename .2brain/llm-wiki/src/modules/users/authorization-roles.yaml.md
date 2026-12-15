---
source: src/modules/users/authorization-roles.yaml
source_sha256: 3665b484e4b8a1afb8e79ec82357df89c4ea377d5d44b040322556b9108e3cb8
context_sha256: a179aa36dd4d451063f8cf920cc0accd8a55b0565cd0cf18cdd86515b4b32ee9
generated_at: 2026-12-14T14:33:18.390913+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/authorization-roles.yaml

## Purpose
Declares which permissions each role holds from the users module. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. Background is in `docs/understand/authorization-model.md`.

## Key elements
- `grants` is the top-level map of role name to a list of permission names.
- `support` holds `UserDisplay` and `UserEditing`.
- `moderator` holds `UserDisplay`, `UserCreation`, `UserEditing`, `UserBanning` and `UserErasure`.
- `admin` holds `UserDisplay`, `UserCreation`, `UserEditing`, `UserBanning` and `UserErasure`.

## Relationships
- The sibling file `src/modules/users/authorization.yaml` is the module's other authorization file. This file only lists which roles hold which permission names. The file comment says the route `delete:User` carries `stepUp: critical`, which is presumably defined in that file, but its contents aren't shown here.

## Notes
- `UserErasure` is listed explicitly for `moderator` rather than granted through a wildcard. The comment says this is deliberate, so that the role gaining it was a decision someone made rather than a rule it absorbed.
- Holding `UserErasure` is not enough on its own. The erase route still requires a freshly proved session, because `delete:User` carries `stepUp: critical`.
- `support` has no creation, banning or erasure permissions.
- The header says this is a source file feeding a generated file, `shared/rules/authorization-roles.generated.yaml`. Edit it here and rerun `npm run regenerate`, not the generated output.
