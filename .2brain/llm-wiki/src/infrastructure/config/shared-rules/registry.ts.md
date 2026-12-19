---
source: src/infrastructure/config/shared-rules/registry.ts
generated_at: 2026-12-19T10:59:22.057808+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/registry.ts

## Purpose
Single list of every shared rules file and its Zod schema. The `regenerate` step reads it to write `shared/rules/schemas/<name>.generated.schema.json`, plus a generated TypeScript file for entries that declare one. The boot-time loaders read the same schemas. It uses relative imports only.

## Key elements
- `SharedRuleEntry` (interface) describes one rules file:
  - `schema`: the `z.ZodType` the document must satisfy.
  - `generate?`: a `GenerateSpec`. It is present when the data types a union, so code imports a generated TS file instead of the YAML.
  - `file?`: the data file under `shared/rules/`, used when it isn't `<key>.yaml`. An assembled file is `<key>.generated.yaml`.
- `SHARED_RULES`: a `Readonly<Record<string, SharedRuleEntry>>` keyed by rule name. The key also names the schema file. It has 12 entries. Each `generate.out` is a target path that the generator writes:
  - `audit-actions` targets `src/infrastructure/observability/audit-actions.generated.ts`, exporting `coreAuditActions` as a `keyed-list` of `actions`.
  - `cookies` reads `cookies.generated.yaml` and targets `src/infrastructure/http/cookies.generated.ts`, exporting `cookieData`.
  - `defaults` targets `src/infrastructure/config/defaults.generated.ts`, exporting `sharedDefaults`.
  - `images` targets `src/infrastructure/adapters/images.generated.ts`, exporting `imageRuleData`.
  - `jobs` targets `src/app/jobs.generated.ts`, exporting `appJobData`.
  - `metrics` targets `src/infrastructure/observability/metrics.generated.ts`, exporting `infrastructureMetricData`.
  - `outbox` targets `src/kernel/outbox.generated.ts`, exporting `outboxRuleData`.
  - `rate-limits` targets `src/infrastructure/http/middlewares/rate-limits.generated.ts`, exporting `infrastructureRateLimitData`.
  - `semantic-log-names` targets `src/infrastructure/adapters/semantic-log-names.generated.ts`, exporting `semanticLogNameData`.
  - `vat` targets `src/modules/tax-rules/vat.generated.ts`, exporting `vatRules`.
  - `frontend-links` and `log-redaction` have a schema only and generate no TS.

## Relationships
- Imports one `*Schema` from each sibling file: `audit-actions`, `cookies`, `defaults`, `frontend-links`, `images`, `jobs`, `log-redaction`, `metrics`, `outbox`, `rate-limits`, `semantic-log-names` and `vat`. Each schema is registered under its own key.
- Imports the `GenerateSpec` type from `generate-spec.ts`. It is used for each entry's `generate` config.
- `scripts/contracts/generate-shared-rule-schemas.ts` is a graph neighbor. The header says `regenerate` consumes this registry to produce the JSON schemas and generated TS.
- The header also says the boot-time loaders read these schemas.

## Notes
- Every generated export in this file uses `shape: 'verbatim'`, except `coreAuditActions`, which uses `keyed-list`.
- Several descriptions say the generated data is only part of the picture. For example, `jobs.ts` adds what each job runs, and `rate-limit.ts` adds key and skip logic.
- To add a rules file, add a schema module and register it here. Add `generate` only if code needs typed access to the data.
