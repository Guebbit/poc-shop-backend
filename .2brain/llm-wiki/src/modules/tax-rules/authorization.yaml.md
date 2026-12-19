---
source: src/modules/tax-rules/authorization.yaml
source_sha256: 2dba8272f4fcc1af469ba08385b3ae6ad83c8271965bdd5e86b23feaf1f89364
context_sha256: 1f647794fc9879e787b58a78d9e74607e6fb9d162e673c78dffef8aa85481e25
generated_at: 2026-12-19T12:17:07.462110+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/authorization.yaml

## Purpose
Declares the authorization model for the `tax-rules` module. It defines the permission rules (action on a subject) for VAT rates and VAT country rules, and groups them into named sets that can be assigned as capabilities.

## Key elements
- **`rules`**: two permission rules, both on subject `TaxRule`, module `tax-rules`, scope `tenant`:
  - `read`: list VAT rates and VAT country rules, past and future.
  - `create`: add a VAT rate or VAT country rule, dated from today or later. It carries `stepUp: critical`.
- **`sets`**: two named bundles of rules, referenced as `action:Subject`:
  - `TaxRuleDisplay`: contains `read:TaxRule`.
  - `TaxRuleManagement`: contains `create:TaxRule`.

## Relationships
- `authorization-roles.yaml` is the sibling file in the same module. This file defines the rules and sets, and the roles file is its graph neighbor. Nothing in this file's content references it, so how roles consume the sets isn't shown here.

## Notes
- `stepUp: critical` on `create` has an inline comment giving the reason. Future prices split their VAT by these rules and legal documents quote them. A stolen access token also says nothing about how recently its holder entered their password, so recent re-authentication is required.
- There are no `update` or `delete` rules. The `TaxRuleManagement` description says entries are never edited or removed.
- `TaxRuleManagement` grants only `create:TaxRule`. It does not include `read`, so it doesn't contain `TaxRuleDisplay`'s permission.
