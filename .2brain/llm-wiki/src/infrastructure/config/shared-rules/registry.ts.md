---
source: src/infrastructure/config/shared-rules/registry.ts
generated_at: 2026-12-15T06:04:19.223021+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/registry.ts

## Purpose
Central list of every shared rules file and its Zod schema. The `regenerate` step reads it to write `shared/rules/schemas/<name>.generated.schema.json`, plus a generated TypeScript file for entries that declare one. The boot-time loaders read the same schemas. It must use relative imports only (see `load.ts`).

## Key elements
- `SharedRuleEntry` (interface):
  - `schema`: the Zod type the document must satisfy.
  - `generate?`: a `GenerateSpec`. It is present when code needs the data as types (for example, a union), so code imports a generated TS file instead of the YAML.
  - `file?`: the data file under `shared/rules/`, used when it isn't `<key>.yaml`. An assembled file is `<key>.generated.yaml`.
- `SHARED_RULES`: a read-only record from rule name to `SharedRuleEntry`. The key also names the schema file. The entries are:
  - `audit-actions`: generates `audit-actions.generated.ts` under `src/infrastructure/observability/`, exporting `coreAuditActions` (shape `keyed-list`, field `actions`).
  - `cookies`: data file `cookies.generated.yaml`. Generates `cookies.generated.ts` under `src/infrastructure/http/`, exporting `cookieData`.
  - `defaults`: generates `defaults.generated.ts` under `src/infrastructure/config/`, exporting `sharedDefaults`.
  - `frontend-links`: schema only.
  - `images`: generates `images.generated.ts` under `src/infrastructure/adapters/`, exporting `imageRuleData`.
  - `jobs`: generates `jobs.generated.ts` under `src/app/`, exporting `appJobData`.
  - `log-redaction`: schema only.
  - `metrics`: generates `metrics.generated.ts` under `src/infrastructure/observability/`, exporting `infrastructureMetricData`.
  - `outbox`: generates `outbox.generated.ts` under `src/kernel/`, exporting `outboxRuleData`.
  - `rate-limits`: generates `rate-limits.generated.ts` under `src/infrastructure/http/middlewares/`, exporting `infrastructureRateLimitData`.
  - `semantic-log-names`: generates `semantic-log-names.generated.ts` under `src/infrastructure/adapters/`, exporting `semanticLogNameData`.

## Relationships
- Each sibling file (`audit-actions.ts`, `cookies.ts`, `defaults.ts`, `frontend-links.ts`, `images.ts`, `jobs.ts`, `log-redaction.ts`, `metrics.ts`, `outbox.ts`, `rate-limits.ts`, `semantic-log-names.ts`) exports a `*Schema` that this file imports and attaches to its entry.
- `generate-spec.ts` supplies the `GenerateSpec` type used by `generate`.
- `scripts/contracts/generate-shared-rule-schemas.ts` is a neighbor in the dependency graph. By the module doc, schema generation (`regenerate`) consumes this registry.

## Notes
- Every `generate` export in this file uses the `verbatim` shape except `audit-actions`, which uses `keyed-list`.
- The descriptions in the export specs show how the generated data pairs with hand-written code. For example, `jobs.ts` adds what each job runs, and `rate-limit.ts` adds key and skip logic.
- The `defaults` and `outbox` descriptions say environment variables override some values.
- Adding a rules file means adding an entry here. The key determines the schema file name.
