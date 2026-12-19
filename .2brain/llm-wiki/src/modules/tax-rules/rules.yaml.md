---
source: src/modules/tax-rules/rules.yaml
source_sha256: 2f01fdef3c615074aab6176fd05363071873a1311cdc4117034dccce6542f5c7
context_sha256: 9e9c361c3a83f97ff636efa5e644d6e265d2a061272bb1b7187b5dea7ef9b33e
generated_at: 2026-12-19T12:19:39.101202+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/rules.yaml

## Purpose
Declares the audit action names for the tax-rules module as plain data. The header says the PHP twin copies this data. The strings type the app-wide `AuditActionMap` union, so a generator turns them into TypeScript.

## Key elements
- `audit`: a list of entries, each with two fields:
  - `value`: the dotted audit action name.
  - `description`: a human-readable sentence about the action.
- The six entries cover `viewed` and `created` for three resources:
  - `admin.tax_rate.*` (VAT rate entries)
  - `admin.exemption_reason.*` (exemption-reason entries)
  - `admin.country_setting.*` (country-setting entries)

## Relationships
- `src/modules/tax-rules/openapi.yaml` sits next to this file in the same module. The file content shows no reference between the two, so I can't describe any link beyond that.

## Notes
- The app does not read this file at boot. The header says `npm run regenerate` writes a generated TypeScript file from it.
- The constant key is derived from `value`: uppercase it and replace `.` with `_`. For example, `admin.tax_rate.viewed` becomes `ADMIN_TAX_RATE_VIEWED`.
- To add an audit action, add an entry here and re-run the generator. Don't hand-edit the generated output.
- Keep the PHP copy in step with this file, since it is a twin that copies this data.
