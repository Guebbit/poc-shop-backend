---
source: scripts/contracts/generate-shared-rule-schemas.ts
generated_at: 2026-12-14T10:17:46.267041+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-shared-rule-schemas.ts

## Purpose
A `tsx` script, run as part of `npm run regenerate`, that derives two kinds of committed artifacts from the shared rules files. It writes a JSON Schema for each rules file's Zod schema (so the PHP twin, which has no Zod, can validate with any JSON Schema library). It also writes `as const` TypeScript files so code imports the rules instead of reading YAML. With `--check`, a stale file is reported instead of rewritten. That flag is handled inside `writeOrCheck`, not in this file.

## Key elements
- `SHARED_DIRECTORY`: `<repo>/shared`, the root under which schemas are written.
- `GeneratedSource`: interface `{ source, schema, spec }` describing a YAML file, the Zod schema it is validated against, and the `GenerateSpec` saying what TypeScript to write.
- `SCHEMA_EXPORTS`: list of `[folder, name, schema]` tuples. It holds every `SHARED_RULES` entry (folder `rules`), plus `authorization-roles` (`rolesDocumentSchema`, folder `rules`) and `personas` (`personasSchema`, folder `scenarios`).
- `writeSchemas()`: for each export, calls `z.toJSONSchema` (Zod 4) and writes `shared/<folder>/schemas/<name>.generated.schema.json`.
- `loadModuleSource(moduleName)`: dynamically imports `src/modules/<m>/rules.schema.ts` and reads its `rulesSchema` and `rulesGenerate` exports.
- `camelCaseOf`: converts a kebab-case folder name to camelCase.
- `ModuleBlock` / `MODULE_BLOCKS`: table of blocks a `module.yaml` may carry as data. Current rows are `rateLimits` (exported as `<camel>RateLimitData`, written to a `rate-limits.generated.ts` file in the module's folder) and `jobs` (exported as `<camel>JobData`, written to a `jobs.generated.ts` file in the module's folder). Adding a block means adding a row.
- `collectBlockSources(block)`: for each module with a `module.yaml` that contains the block's key, builds a `GeneratedSource`. It uses a loose object schema and a `verbatim` export.
- `STEP_UP_SOURCE`: hand-listed source reading `shared/authorization-keys.generated.yaml` and generating the `stepUpWindowData` export into a `step-up.generated.ts` file under `src/kernel/`.
- `collectSources()`: gathers all sources in this order: registry entries that have `generate`, module `rules.yaml` files, `STEP_UP_SOURCE`, then module blocks.
- `writeGenerated(entry)`: parses the YAML, validates it with the schema, renders it, formats it with the repo's config, and writes or checks the result.

The module-level tail runs `writeSchemas()`, then writes all generated sources in parallel. Any error goes to `failScript`.

## Relationships
- `src/infrastructure/config/shared-rules/registry.ts`: provides `SHARED_RULES` (schema, optional `generate` spec, optional `file`) for both the schema exports and the TS sources.
- `generate-spec.ts`: provides the `GenerateSpec` type for what each generated TS file contains.
- `jobs.ts`, `rate-limits.ts`, `step-up.ts`: provide `jobsBlockSchema`, `rateLimitsBlockSchema`, and `stepUpDocumentSchema`.
- `src/kernel/permissions.ts`: provides `rolesDocumentSchema`.
- `scenarios/personas-schema.ts`: provides `personasSchema`. It sits outside infrastructure because infrastructure must not import it.
- `scripts/modules-on-disk.ts`: provides `MODULES_ROOT`, `REPO_ROOT`, and `modulesWith` for module discovery.
- `scripts/contracts/generated-file.ts`: provides `writeOrCheck`, which does the write-or-compare.
- `scripts/contracts/shared-rules-render.ts`: provides `renderGenerated`, which turns a document and spec into TS source text.
- `scripts/scaffold/format-text.ts`: provides `formatWithRepoConfig`, applied to the rendered text before it is written.
- `scripts/fail-script.ts`: provides `failScript`, the top-level error handler.
- `tests/unit/scripts/contracts/personas-bundle.test.ts` is listed as a neighbor. Nothing in this file shows how it interacts with it.
- `src/infrastructure/config/fields.ts` is also listed as a neighbor. This file does not import it directly.

## Notes
- Modules are discovered on disk (`rules.yaml` + `rules.schema.ts`, and `module.yaml` blocks), not listed by hand.
- The step-up source is the one source not in the registry. Its YAML lives in the permission keys document, not in `shared/rules/<name>.yaml`.
- A registry entry's source path is `shared/rules/${entry.file ?? `${name}.yaml`}`.
- A YAML syntax error throws from `yaml`'s `parse`, and Zod validation failure throws from `schema.parse`. Both end up in `failScript`.
- Reference doc: `docs/understand/shared-rules.md#_3-·-layout`.
