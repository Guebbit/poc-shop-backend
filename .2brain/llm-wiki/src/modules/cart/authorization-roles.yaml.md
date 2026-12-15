---
source: src/modules/cart/authorization-roles.yaml
source_sha256: 6fb9ef9c38c4a270b356d8db7a406c34075a3f129e49496e30c0ad4d5e008893
context_sha256: 73c200bf0f416d6a5aefa07bcedb06f3f85c25e1fda842a9b7e63e4af1751b2a
generated_at: 2026-12-14T12:17:31.173832+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/authorization-roles.yaml

## Purpose
Declares which permissions each role or audience is granted by the cart module. Its contents are merged into the shared generated roles file by `npm run regenerate`. The file's header points to `docs/understand/authorization-model.md` for the model.

## Key elements
- `grants`: top-level map from role/audience name to a list of permissions granted by this module.
- `grants.customer`: currently holds a single permission, `CartCheckout`.

## Relationships
- `shared/rules/authorization-roles.generated.yaml`: the merge target. The header says this file's grants are merged into it by `npm run regenerate`.
- `src/modules/cart/authorization.yaml`: the sibling authorization file in the same module. The visible content doesn't say how the two interact.

## Notes
- The generated file is produced by `npm run regenerate`, so grant changes belong in this file. Edits made directly to the generated file would presumably be overwritten.
- Only the `customer` role is granted anything here.
