---
source: src/modules/products/authorization-roles.yaml
source_sha256: 8244a3f9115109c1e950360d0a9d923474aa23682198e60529bffacf4f7b8e06
context_sha256: 5bd35308ec1c8fd85bf41e5dd8f1f9fa51fa1d4cf4cc1b84a2c2c0fc103239cb
generated_at: 2026-12-14T13:48:56.845571+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/authorization-roles.yaml

## Purpose
Declares which authorization rule sets each role and audience gets from the products module. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The authorization model is described in `docs/understand/authorization-model.md`.

## Key elements
A single top-level `grants:` map from role or audience to a list of rule-set names:

- `manager`: `ProductDisplay`, `ProductManagement`.
- `warehouse`: `ProductDisplay` only. This is the wide read, which includes drafts. Price and delete stay with the manager.
- `editor`: `ProductDisplay`, `ProductManagement`.
- `admin`: `ProductDisplay`, `ProductManagement`.
- `guest`, `unverified`, `customer`: `ProductStorefront`.

## Relationships
- `src/modules/products/authorization.yaml` is the sibling file in the same module. The names granted here (`ProductDisplay`, `ProductManagement`, `ProductStorefront`) refer to rule sets, and this file only assigns them to roles. The sibling file is the likely place they are defined, but its content isn't shown here.

## Notes
- The file's contents are merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`, so edit this module file instead of the generated output.
- A product write stacks `update:Product` and a translations rule (`Translation*`, in the root file). A manager editing a listing therefore also needs the translation sets, which are granted by name elsewhere.
- `ProductDisplay` is the wide read, drafts included. The narrow `read:Product` is restricted to active rows. Editors need the wide read because they work on drafts. Warehouse needs it so the stock form's product picker can list unpublished products.
- Customer-facing audiences (`guest`, `unverified`, `customer`) get only the storefront set.
