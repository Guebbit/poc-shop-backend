---
source: src/modules/api-keys/authorization-roles.yaml
source_sha256: 0eba95b231b5e37ce748fc5227412d709670d0570b2d758d7c55bcf0f48d7331
context_sha256: 946536060e6864e8e091e0356dbc2374c4fa6f5aa99e6fadd5868517970e36e6
generated_at: 2026-12-19T11:20:06.113466+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/authorization-roles.yaml

## Purpose
Declares which authorization grants the API keys module gives to each role. Per its header comment, it is merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. Background is in `docs/understand/authorization-model.md`.

## Key elements
- `grants`: top-level map from role (or audience) name to the list of grants it holds from this module.
- `grants.admin`: gives the admin role two grants, `ApiKeyDisplay` and `ApiKeyManagement`.

## Relationships
- `src/modules/api-keys/authorization.yaml`: the module's other authorization file. This file only assigns the `ApiKeyDisplay` and `ApiKeyManagement` grants to roles. This file doesn't show where those grants are defined, so check `authorization.yaml` for that.
- `src/modules/audit-logs/authorization-roles.yaml`, `src/modules/cart/authorization-roles.yaml` and `src/modules/delivery/authorization-roles.yaml`: sibling files with the same name in other modules. Each one contributes its own module's role grants to the same generated file.

## Notes
- The merged file `shared/rules/authorization-roles.generated.yaml` is generated, so don't edit it directly. Change this file and re-run `npm run regenerate`.
- Only `admin` has grants here. Any other role or audience gets nothing from this module.
