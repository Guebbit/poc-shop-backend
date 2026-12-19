---
source: src/modules/tax-rules/audit.ts
source_sha256: 4739212a3b3b1e93c46748210c16633c4c5f4cf57d697bb130e5ea6daeb884c3
context_sha256: fe82294315d499d27a99534aa3012337c33812024d282be948979758b2a13b5d
generated_at: 2026-12-19T12:16:59.606630+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/audit.ts

## Purpose
Declares the audit actions the `taxRules` module emits. It uses TypeScript module augmentation, so the app-wide audit action union grows only when this module is enabled. The module doc says the actions cover list and add operations on the three entry kinds (rates, exemption reasons, country settings). Reads are audited as well as writes, so the log can show who looked at the records.

## Key elements
- `taxRulesAuditActions`: re-exported from `./rules.generated`. This is the module's audit action vocabulary, generated from `rules.yaml`.
- `AuditActionMap` augmentation: declared in `@infrastructure/observability/audit`. It adds a `taxRules` key whose type is the union of the values of `taxRulesAuditActions`.

## Relationships
- `src/modules/tax-rules/services/entries.ts`, `src/modules/tax-rules/tests/integration/bootstrap.test.ts`, `src/modules/tax-rules/tests/integration/country-rules.test.ts` and `src/modules/tax-rules/tests/integration/rates.test.ts` are linked to this file through the dependency graph. This file's content doesn't show how they use it. Presumably the entries service is where the actions are emitted and the tests exercise it, but that is not visible here.

## Notes
- The file has no runtime logic of its own. It re-exports the generated constant and adds a type-level declaration.
- `taxRulesAuditActions` comes from `./rules.generated` and the augmented `AuditActionMap` lives in `@infrastructure/observability/audit`. The header points to that file for why the augmentation pattern is used.
- Edit `rules.yaml` to change the action vocabulary, not this file, because the values are generated.
- Further docs are referenced in the header: `docs/operate/winston.md#audit-events` and `docs/modules/tax-rules.md#the-pipeline`.
