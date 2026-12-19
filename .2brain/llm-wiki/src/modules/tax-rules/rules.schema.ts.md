---
source: src/modules/tax-rules/rules.schema.ts
source_sha256: 8676b3a242cc3036d9612f8cfc5e6444d3615bab95383935973c9a3c0218f21c
context_sha256: 6277b53e7bc3f1afb11644d8caa61e5b9910f601b0be8f9824a0038ad1c62f4c
generated_at: 2026-12-19T12:19:31.413253+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/rules.schema.ts

## Purpose
Defines the schema of this module's `rules.yaml` and the spec for what `npm run regenerate` produces from it. For the `tax-rules` module, the only data in `rules.yaml` is the audit action names. The names are kept as data so that the PHP twin can copy them. The module doc points to `docs/understand/shared-rules.md#_5-·-adding-a-rule` for adding a rule.

## Key elements
- **`rulesSchema`**: a strict zod object (`z.strictObject`), so unknown keys are rejected. It has one field, `audit`, built with `keyedListSchema(...)`. Each key must match `/^[a-z][\d_a-z]*(\.[a-z][\d_a-z]*){1,3}$/`. That means 2 to 4 dot-separated lowercase segments, each starting with a letter and containing only letters, digits and underscores (for example `noun.verb`). Names must be unique across modules.
- **`rulesGenerate`** (a `GenerateSpec`): tells the generator what to produce from `rules.yaml`, with the output path set in its `out` field. It declares one export:
  - `exportName`: `taxRulesAuditActions`
  - `shape`: `keyed-list`
  - `field`: `audit`
  - `description`: "The audit action vocabulary this module owns."

## Relationships
- Imports `keyedListSchema` and the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`. That file supplies the keyed-list schema helper and the spec type this file's generate config must follow.

## Notes
- Edit `rules.yaml` and regenerate. Don't hand-edit the generated output.
- The `audit` regex is the only naming constraint visible in this file. Cross-module uniqueness is stated in a comment, and nothing in this file enforces it.
