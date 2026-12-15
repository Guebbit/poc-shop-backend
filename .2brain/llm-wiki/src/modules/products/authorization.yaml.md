---
source: src/modules/products/authorization.yaml
source_sha256: af69bc26299b67bedf6ec8e58658d57cd0b744f96d5d952b0843bc96d1aa8c45
context_sha256: 9058351e833e63a74461fcef32814f9543f3d8b4316f87a9fc4ce63233122a82
generated_at: 2026-12-14T13:49:02.122521+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `products` module. Rules are the individual permissions (action on a subject), and sets bundle them into named groups that can be granted together.

## Key elements
- **`rules`**: five tenant-scoped permissions on the `Product` subject, all with `module: products`:
  - `read`: active, undeleted products only (conditions `active: true`, `deletedAt: null`). This is the storefront's own view.
  - `display`: every product regardless of publish state, so staff can see drafts. It has no conditions.
  - `create`: add a product to the catalogue.
  - `update`: change a product, including its price and published state.
  - `delete`: remove a product. It is separate from `update` because of its larger blast radius.
- **`sets`**: named bundles of rules, referenced as `action:Subject`:
  - `ProductStorefront`: `read:Product`.
  - `ProductDisplay`: `display:Product`.
  - `ProductManagement`: `create:Product`, `update:Product` and `delete:Product`.

## Relationships
- `authorization-roles.yaml` is a sibling file in the same module. It is the likely place where these sets are assigned to roles, but that file isn't shown here, so the exact link is unconfirmed.
- `openapi.yaml` is the module's API description. Nothing in this file refers to it directly.

## Notes
- `read` and `display` are deliberately different. `read` is filtered by conditions, while `display` is unfiltered.
- The `ProductManagement` description mentions "bring back" (restoring) products. No separate restore rule exists here, so that capability is not visibly covered by `create`, `update` or `delete`.
- `ProductManagement` does not include `read` or `display`.
