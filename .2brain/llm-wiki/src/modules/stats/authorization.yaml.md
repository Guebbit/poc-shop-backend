---
source: src/modules/stats/authorization.yaml
source_sha256: 843e4f447eb67b391fe8d1959d772cecd1c72878f05e1c1b075815292b843dde
context_sha256: 059395d7924b646fe94627ef58547c6c3c7acd55ebec92b2825b6e4e2dba6e44
generated_at: 2026-12-14T14:18:18.305647+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stats/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `stats` module. It defines which permission exists for viewing a shop's sales numbers and bundles it into a named set that can be granted.

## Key elements
- **`rules`**: one rule, `read:Stats`.
  - `module: stats`, `scope: tenant`, `credential: false`.
  - Description: read the shop's sales numbers (revenue, orders, products, customers, the payments mix).
- **`sets`**: one set, `StatsDisplay` (module `stats`), described as "Read the shop's sales numbers". It contains the single rule `read:Stats`.

## Relationships
- `authorization-roles.yaml` sits beside this file in the same module. Roles there would most likely reference the `StatsDisplay` set or the `read:Stats` rule defined here. This is inferred from the file layout, not shown in this file.
- `openapi.yaml` is the module's API spec. This file only declares the permission and does not reference the API spec.

## Notes
- Rules are written as `action:Subject` (`read:Stats`), and sets refer to rules in that form.
- `scope: tenant` limits the permission to the tenant level.
- `credential: false` is set on the rule. This file does not say what the flag controls.
