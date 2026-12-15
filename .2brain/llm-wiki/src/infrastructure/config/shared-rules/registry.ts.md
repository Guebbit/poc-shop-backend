---
source: src/infrastructure/config/shared-rules/registry.ts
generated_at: 2026-12-14T10:55:55.310251+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/registry.ts

## Purpose
Single list of every shared rules file together with its Zod schema. The `regenerate` step reads it to write `shared/rules/schemas/<name>.generated.schema.json`, plus a generated TypeScript file for entries that declare one. The boot-time loaders read the same schemas. It uses relative imports only.

## Key elements
- `SharedRuleEntry` (interface): one rules file.
  - `schema`: the `z.ZodType` the document must satisfy.
  - `generate?`: a `GenerateSpec`. It is present when the data types a union, so code imports a generated TS file instead of the YAML.
  - `file?`: the data file under `shared/rules/`, needed only when it isn't `<key>.yaml`. An assembled file is `<key>.generated.yaml`.
- `SHARED_RULES`: a read-only `Record<string, SharedRuleEntry>` from rule name to entry. The schema file is named by the key. Entries:

| Key | Generated output (`generate.out`) | Export |
|---|---|---|
| `audit-actions` | `src/infrastructure/observability/audit-actions.generated.ts` | `coreAuditActions` (`keyed-list`, field `actions`) |
| `cookies` | `src/infrastructure/http/cookies.generated.ts` | `cookieData` (field `cookies`) |
| `defaults` | `src/infrastructure/config/defaults.generated.ts` | `sharedDefaults` (field `defaults`) |
| `images` | `src/infrastructure/adapters/images.generated.ts` | `imageRuleData` (field `images`) |
| `jobs` | `src/app/jobs.generated.ts` | `appJobData` (field `jobs`) |
| `metrics` | `src/infrastructure/observability/metrics.generated.ts` | `infrastructureMetricData` (field `metrics`) |
| `outbox` | `src/kernel/outbox.generated.ts` | `outboxRuleData` (field `outbox`) |
| `rate-limits` | `src/infrastructure/http/middlewares/rate-limits.generated.ts` | `infrastructureRateLimitData` (field `rateLimits`) |
| `semantic-log-names` | `src/infrastructure/adapters/semantic-log-names.generated.ts` | `semanticLogNameData` (field `semanticLogNames`) |
| `frontend-links` | none | schema only |
| `log-redaction` | none | schema only |

Every export other than `coreAuditActions` uses the `verbatim` shape.

## Relationships
- Each sibling file (`audit-actions`, `cookies`, `defaults`, `frontend-links`, `images`, `jobs`, `log-redaction`, `metrics`, `outbox`, `rate-limits`, `semantic-log-names`) supplies the `*Schema` that is registered here.
- `generate-spec.ts` supplies the `GenerateSpec` type, which is imported as a type only.
- `scripts/contracts/generate-shared-rule-schemas.ts` is a neighbor in the dependency graph. The header names `regenerate` as the consumer that writes the schema JSON and generated TS from this list.
- The header says the boot-time loaders use these schemas.

## Notes
- Adding a rules file means adding an entry here. It must be keyed by the rule name, because the key names the schema file.
- Only `cookies` sets `file` (`cookies.generated.yaml`). It is the only entry whose data file is an assembled one, not `<key>.yaml`.
- Descriptions in the `generate` specs mention hand-written companions. For example, `jobs.ts` adds what each job runs, and `rate-limit.ts` adds key and skip logic. Per those descriptions, the generated files hold only the data.
- Imports must stay relative, not path aliases.
