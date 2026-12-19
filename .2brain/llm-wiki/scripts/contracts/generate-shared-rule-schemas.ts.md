---
source: scripts/contracts/generate-shared-rule-schemas.ts
source_sha256: dbb9a3646bd05177fbca4e9f41b5f8998521a4f62fe327648b9d4d1190a3ba1c
context_sha256: b1bc3cfefb7a0bef8c8532c6f56e3cc29cd119d3b0eba39b3ede313985c025ff
generated_at: 2026-12-19T10:40:05.176519+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-shared-rule-schemas.ts

## Purpose
A `tsx` script, run as part of `npm run regenerate`, that derives two kinds of committed artifacts from the shared rules files. The first is a JSON Schema for each rules file's Zod schema, so the PHP twin (which has no Zod) can validate with any JSON Schema library. The second is a generated `as const` TypeScript file for rules files that type a union or hold plain numbers, so code imports the TypeScript instead of reading YAML. With `--check`, it reports stale files instead of rewriting them.

## Key elements
- `SHARED_DIRECTORY`: the `shared/` folder under `REPO_ROOT`. Schema JSON files are written beneath it.
- `GeneratedSource`: an interface with three fields: `source` (repo-relative YAML path), `schema` (the Zod schema it is checked against) and `spec` (a `GenerateSpec` saying what to write and where).
- `SCHEMA_EXPORTS`: the list of `[folder, name, schema]` tuples to export as JSON Schema. It holds every `SHARED_RULES` entry (folder `rules`), plus `authorization-roles` (`rolesDocumentSchema`) and `personas` (`personasSchema`, folder `scenarios`).
- `writeSchemas()`: converts each schema with `z.toJSONSchema` (Zod 4's built-in exporter) and writes or checks `shared/<folder>/schemas/<name>.generated.schema.json`.
- `loadModuleSource(moduleName)`: dynamically imports a module's `rules.schema.ts` and reads `rulesSchema` and `rulesGenerate`. It returns a `GeneratedSource` for `src/modules/<m>/rules.yaml`.
- `camelCaseOf`: converts a kebab-case folder name to camelCase.
- `ModuleBlock` and `MODULE_BLOCKS`: a table of data blocks a `module.yaml` can carry. There are two rows, `rateLimits` and `jobs`. Each is written into the module's folder as a generated TypeScript file, with the file name taken from the row's `file` field. Each row gives the key, its schema, the output file, an export-name function and a description function. Adding a block means adding a row.
- `collectBlockSources(block)`: for every module with a `module.yaml` that contains `block.key`, builds a source. It uses a loose object schema and a `verbatim` export of that key.
- `STEP_UP_SOURCE`: a hand-listed source. It reads `shared/authorization-keys.generated.yaml` and writes a generated TypeScript file under `src/kernel/`, exporting `stepUpWindowData` from the `stepUp` field.
- `collectSources()`: gathers all sources in this order: registry entries that have `generate`, module `rules.yaml` sources, `STEP_UP_SOURCE`, then module block sources.
- `writeGenerated(entry)`: parses the YAML and validates it with the entry's schema. It renders the TypeScript with `renderGenerated`, formats it with the repo's config, and writes or checks it.
- Top level: runs `writeSchemas()`, then `collectSources()` followed by `writeGenerated` on every source in parallel. Failures go to `failScript`.

## Relationships
- `scripts/contracts/generated-file.ts`: supplies `writeOrCheck`, which does the write-or-compare. Its last argument here is the `'npm run regenerate'` hint.
- `scripts/contracts/shared-rules-render.ts`: supplies `renderGenerated(source, spec, document)`, which produces the TypeScript text.
- `scripts/scaffold/format-text.ts`: supplies `formatWithRepoConfig`, which formats the generated code.
- `scripts/modules-on-disk.ts`: supplies `MODULES_ROOT`, `REPO_ROOT` and `modulesWith`, used to discover modules.
- `scripts/fail-script.ts`: the top-level error handler.
- `src/infrastructure/config/shared-rules/registry.ts`: supplies `SHARED_RULES`, the main list of rules files, schemas and generate specs.
- `src/infrastructure/config/shared-rules/generate-spec.ts`: supplies the `GenerateSpec` type.
- `src/infrastructure/config/shared-rules/jobs.ts` and `src/infrastructure/config/shared-rules/rate-limits.ts`: supply `jobsBlockSchema` and `rateLimitsBlockSchema`.
- `src/infrastructure/config/shared-rules/step-up.ts`: supplies `stepUpDocumentSchema`.
- `src/kernel/permissions.ts`: supplies `rolesDocumentSchema`.
- `scenarios/personas-schema.ts`: supplies `personasSchema`.
- `src/infrastructure/config/fields.ts` and `tests/unit/scripts/contracts/personas-bundle.test.ts` are graph neighbors. This file does not import them, and its content shows no direct interaction with either.

## Notes
- The personas and roles schemas are listed here instead of in the registry because of import boundaries. Infrastructure must not import `scenarios/`, and the kernel loads its own roles schema at boot.
- The step-up windows are listed here instead of in the registry because the registry covers only `shared/rules/<name>.yaml` files.
- `module.yaml` blocks are validated with `z.looseObject`, so the rest of the descriptor is left to `module-descriptor.ts`.
- YAML syntax errors surface through `yaml`'s `parse`, which throws with the line number.
- `writeSchemas()` runs synchronously before the async generation starts.
