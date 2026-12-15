---
source: src/modules/api-keys/authorization-roles.yaml
source_sha256: 0eba95b231b5e37ce748fc5227412d709670d0570b2d758d7c55bcf0f48d7331
context_sha256: 96608a69642641b860ca4dcdc66c01a7611fa88aa8b44f11eed5e6a08a9b14b5
generated_at: 2026-12-14T12:07:25.688625+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/authorization-roles.yaml

## Purpose
Declares which authorization grants the api-keys module contributes to each role. Its contents are merged into the shared generated roles file by `npm run regenerate`. The model is documented in `docs/understand/authorization-model.md`.

## Key elements
- `grants`: top-level map of role or audience name to a list of grant names.
- `grants.admin`: the `admin` role holds `ApiKeyDisplay` and `ApiKeyManagement` from this module.

## Relationships
- `shared/rules/authorization-roles.generated.yaml`: the merge target. `npm run regenerate` combines this file's grants into it.
- `src/modules/api-keys/authorization.yaml`: the sibling file in the same module. This file lists the grants (`ApiKeyDisplay`, `ApiKeyManagement`) that a role holds. The visible content doesn't show whether that file defines them, so check it directly.

## Notes
- The generated file is a build output. Make changes here and re-run `npm run regenerate`, not in the generated file.
- Only `admin` is granted anything in this module.
