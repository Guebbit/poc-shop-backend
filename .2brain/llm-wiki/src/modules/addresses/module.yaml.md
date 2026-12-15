---
source: src/modules/addresses/module.yaml
source_sha256: 999a3a77e75db339f96fbbe3460be27cc6ed1b4e5eeee74eb9d0e0f370071913
context_sha256: ec018fc843346a2b0ebb4dd4900c4b2f21b9e62f60002a0b496746f6fba2bea0
generated_at: 2026-12-14T12:03:29.959520+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/module.yaml

## Purpose
Declares the metadata for the `addresses` module, which is the address book. It is a separate module so that the cart's checkout can use addresses without importing the `account` module.

## Key elements
- `summary`: human-readable description of the module ("The address book, its own module so the cart's checkout can reach it without importing account.").
- `subdomain: supporting`: classifies the module as a supporting subdomain.
- `tags: [tier:shop]`: tags the module with `tier:shop`.
- `dependsOn: []`: declares no dependencies on other modules.

## Relationships
- `src/modules/addresses/module.ts`: the module's code. This manifest sits beside it in the same directory.
- `src/modules/addresses/openapi.yaml`: the API spec in the same module directory.
- `src/modules/cart/module.ts`: the cart module, whose checkout is the consumer the `summary` names as the reason this module exists.

## Notes
- `dependsOn` is empty, so the module is self-contained. It avoids depending on `account`, which is the point of the split.
- The file only holds metadata. It contains no logic.
