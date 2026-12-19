---
source: src/modules/tax-rules/authorization-roles.yaml
source_sha256: 84609fd2a7e3b19d905dbcc3f333a7bd9cd2be40603da5d31a662663a487220a
context_sha256: 13d295b38ab4421cc198434259e87504514e0d12635408bdc543a20434f385a8
generated_at: 2026-12-19T12:17:02.865218+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/authorization-roles.yaml

## Purpose
A small YAML configuration that maps authorization roles to the permissions (grants) they receive for the tax-rules module. It currently defines what the `admin` role may do.

## Key elements
- `grants`: top-level map of role name to a list of granted permissions.
  - `admin`: granted `TaxRuleDisplay` and `TaxRuleManagement`.

## Relationships
- Sits beside `src/modules/tax-rules/authorization.yaml`, the other authorization file in the module. The file content doesn't show how the two reference each other. The permission names here (`TaxRuleDisplay`, `TaxRuleManagement`) are presumably defined there.

## Notes
- Only `admin` is configured. Any other role would need its own entry under `grants`.
- Permission names are plain strings, so a typo would not be caught within this file.
