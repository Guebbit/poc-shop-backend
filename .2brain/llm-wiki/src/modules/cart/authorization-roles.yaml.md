---
source: src/modules/cart/authorization-roles.yaml
source_sha256: 6fb9ef9c38c4a270b356d8db7a406c34075a3f129e49496e30c0ad4d5e008893
context_sha256: 5853af75b93eb89280b5308fd60a21909b0206cb633266b08e5080952f1a7aa6
generated_at: 2026-12-19T11:22:44.316848+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/authorization-roles.yaml

## Purpose
Declares which permissions the cart module grants to each role or audience. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. Background is in `docs/understand/authorization-model.md`.

## Key elements
- `grants`: top-level map from role or audience name to a list of permissions it holds from this module.
- `grants.customer`: currently holds one permission, `CartCheckout`.

## Relationships
- `src/modules/api-keys/authorization-roles.yaml`: the same kind of per-module file. Each module contributes its own grants, and the regenerate step merges them into the shared generated file.
- `src/modules/cart/authorization.yaml`: sits in the same module. It is likely where permissions such as `CartCheckout` are defined, but this file doesn't show that.

## Notes
- The merged output file is generated. Edit this source file and re-run `npm run regenerate`. Don't edit the generated file directly.
- Indentation is 4 spaces.
