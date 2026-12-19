---
source: src/modules/products/authorization.yaml
source_sha256: af69bc26299b67bedf6ec8e58658d57cd0b744f96d5d952b0843bc96d1aa8c45
context_sha256: 2e373c7e6f4fb090d255e4472d590df646ecc75c322a7da083d3353e3fa86c71
generated_at: 2026-12-19T12:04:12.870806+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `products` module. It defines the permitted actions on the `Product` subject and groups them into named sets for assignment elsewhere.

## Key elements
- **`rules`** — five tenant-scoped rules on `Product`, each with an `action`, `subject`, `module`, `scope`, and `description`:
  - `read` — active, undeleted products only (conditions `active: true`, `deletedAt: null`); the storefront view.
  - `display` — every product regardless of publish state, so staff can see drafts. No conditions.
  - `create` — add a product to the catalogue.
  - `update` — change a product, including price and published state.
  - `delete` — remove a product. Kept separate from `update` because of its larger blast radius.
- **`sets`** — named bundles that reference rules as `action:Subject`:
  - `ProductStorefront` → `read:Product`
  - `ProductDisplay` → `display:Product`
  - `ProductManagement` → `create:Product`, `update:Product`, `delete:Product`

## Relationships
- `src/modules/products/authorization-roles.yaml` is the sibling file in the same module. This file defines the rules and sets, and the roles file is its counterpart for roles. The content here doesn't show how the two are linked.

## Notes
- `read` and `display` are deliberately different: `read` is filtered by conditions, while `display` is unconditional.
- The `ProductManagement` description mentions "bring back" products, but no restore rule is defined here. Only `create`, `update`, and `delete` are included.
- All rules and sets are tagged `module: products`. The rules use `scope: tenant`.
