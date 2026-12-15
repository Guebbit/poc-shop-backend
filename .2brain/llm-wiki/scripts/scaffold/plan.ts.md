---
source: scripts/scaffold/plan.ts
generated_at: 2026-12-14T10:30:32.526876+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/plan.ts

## Purpose
Describes, as pure data, which files scaffolding a new module will create: a list of repo-relative paths with their unformatted content. Because it never touches the disk, a unit test can assert the plan directly. The CLI is left with only the refusal check, the writes and the process calls.

## Key elements
- `PlannedFile` — `{ path, content }`. The path is repo-relative with forward slashes. The content is unformatted, since the CLI runs Prettier over it before writing.
- `ScaffoldPlan` — `{ names, files }`, the whole plan for one module.
- `planModule(options, labelled = new Set())` — the entry point. It derives names with `deriveNames(options.name, options.entity)` and concatenates the three file groups below.
- `collidingSchemas(names, taken)` — returns which of the module's would-be schema names already exist in the contract. The candidates are built from `names.entity` and `names.plural`: the entity itself, plus its `Actions` and `Sort` variants, the plural's `Response`, and the `Create`, `Replace` and `Update` request schemas. This lets the CLI refuse a scaffold before writing anything.
- Internal builders (not exported):
  - `runtimeFiles` — everything under `src/modules/<kebab>/` regardless of options. This covers module yaml and manifest, barrel, model, repository, presenter, services, domain, routes, factories, `en`/`it` locale files and five controllers (list, get item, post, update, delete).
  - `declarationFiles` — `openapi.yaml`, `authorization.yaml` and `authorization-roles.yaml`. It also adds the audit files when `options.audit` is set.
  - `auditFiles` — `rules.yaml`, `rules.schema.ts`, the generated rules file and `audit.ts`.
  - `testAndDocumentFiles` — unit, integration and contract smoke tests under the module's `tests/` folder, plus `docs/modules/<kebab>.md`.

## Relationships
- `names.ts` supplies `deriveNames` and the `ModuleNames` type, which carry the kebab, plural, entity and camel spellings used in paths and content.
- `options.ts` supplies the `ScaffoldOptions` type (`name`, `entity`, `tier`, `audit`, and so on).
- `templates-code.ts` (imported as `code`) produces the content for the runtime, authorization and audit files.
- `templates-contract.ts` supplies `openapiFragment(names, tier)`.
- `templates-documentation-tests.ts` (imported as `documentation`) supplies the test and docs page content.
- `shared-rules-render.ts` supplies `renderGenerated`, used to write the generated rules file at scaffold time.
- `apply.ts` is a neighbor in the same scaffold folder. `apply.test.ts` and `plan.test.ts` cover the apply step and this plan. From this file alone, the CLI's refusal check and writes are not part of it.

## Notes
- The plan covers only files inside the module folder (plus its docs page). Edits elsewhere belong to `registerModule`, per the doc comment.
- The generated rules file is rendered at plan time, so the module compiles before the first regenerate. The export is named `<pluralCamel>AuditActions`, with shape `keyed-list` over the `audit` field.
- The `labelled` set defaults to empty and feeds the locale files via `code.localeFile`.
