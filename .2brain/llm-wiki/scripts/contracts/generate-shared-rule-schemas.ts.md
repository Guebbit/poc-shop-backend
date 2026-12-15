---
source: scripts/contracts/generate-shared-rule-schemas.ts
generated_at: 2026-12-15T05:57:24.384896+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-shared-rule-schemas.ts

## Purpose
A `tsx` script, run as part of `npm run regenerate`, that derives two kinds of committed artifacts from the shared rules files. It writes a JSON Schema for each Zod schema, so the PHP twin can validate without Zod. It also writes `as const` TypeScript for rules files that type a union or hold plain numbers. With `--check`, it reports stale files instead of rewriting them (that behavior is implemented in `writeOrCheck`).

## Key elements
- `SHARED_DIRECTORY`: `<repo>/shared`, the root for the exported schemas.
- `SCHEMA_EXPORTS`: the list of `[folder, name, schema]` triples to export. It contains every `SHARED_RULES` entry (folder `rules`), `authorization-roles` (`rolesDocumentSchema`, from the kernel) and `personas` (`personasSchema`, folder `scenarios`).
- `writeSchemas()`: runs `z.toJSONSchema` (Zod 4) on each entry. It writes `shared/<folder>/schemas/<name>.generated.schema.json` through `writeOrCheck`.
- `GeneratedSource`: `{ source, schema, spec }`. It describes one YAML file, the Zod schema that checks it, and the `GenerateSpec` saying what to emit.
- `loadModuleSource(moduleName)`: dynamically imports `src/modules/<m>/rules.schema.ts` and reads its `rulesSchema` and `rulesGenerate` exports. The source is `rules.yaml`.
- `camelCaseOf()`: converts a kebab-case folder name to camelCase.
- `MODULE_BLOCKS`: a table of the data blocks a `module.yaml` may carry. There are two rows: `rateLimits` (written to a `rate-limits.generated.ts` file in the module's folder, export `<camel>RateLimitData`) and `jobs` (written to a `jobs.generated.ts` file in the module's folder, export `<camel>JobData`). Adding a block means adding a row.
- `collectBlockSources(block)`: finds modules whose `module.yaml` has the block's key. It builds a `verbatim` spec with a loose object schema, `z.looseObject`, so the rest of the descriptor is ignored.
- `STEP_UP_SOURCE`: a hand-listed source. It reads the `stepUp` field of `shared/authorization-keys.generated.yaml` and writes a generated step-up file under `src/kernel/` (spec `out`: `src/kernel/step-up.generated.ts`, export `stepUpWindowData`).
- `collectSources()`: concatenates the sources in this order: registry entries that have `generate`, module `rules.yaml` sources, `STEP_UP_SOURCE`, then module block sources.
- `writeGenerated(entry)`: parses the YAML and validates it with the schema. It renders with `renderGenerated`, formats with the repo's config, and writes or checks the result.
- Module-level code: calls `writeSchemas()`, then generates all sources in parallel, with `failScript` as the error handler.

## Relationships
- `src/infrastructure/config/shared-rules/registry.ts` (`SHARED_RULES`) supplies the schemas and optional `generate` specs. `generate-spec.ts` supplies the `GenerateSpec` type.
- `jobs.ts`, `rate-limits.ts` and `step-up.ts` (all under `src/infrastructure/config/shared-rules/`) supply `jobsBlockSchema`, `rateLimitsBlockSchema` and `stepUpDocumentSchema`. `src/kernel/permissions.ts` supplies `rolesDocumentSchema`. `scenarios/personas-schema.ts` supplies `personasSchema`.
- `generated-file.ts` supplies `writeOrCheck`, which does the write-or-compare. `shared-rules-render.ts` supplies `renderGenerated`, which builds the TypeScript text.
- `scripts/scaffold/format-text.ts` supplies `formatWithRepoConfig`. `modules-on-disk.ts` supplies `MODULES_ROOT`, `REPO_ROOT` and `modulesWith`. `fail-script.ts` supplies `failScript`.
- `src/infrastructure/config/fields.ts` and `tests/unit/scripts/contracts/personas-bundle.test.ts` are graph neighbors, but this file doesn't import them directly.

## Notes
- The personas and roles schemas are listed here instead of in the registry. Infrastructure must not import `scenarios/`, and the kernel loads the roles schema at boot.
- Module `rules.schema.ts` files must export `rulesSchema` and `rulesGenerate`. The dynamic import is cast, not checked.
- YAML syntax errors come from `yaml`'s `parse`, which names the line. Schema failures come from `schema.parse`. Both go to `failScript`.
- `writeSchemas()` runs synchronously before the async generation starts.
