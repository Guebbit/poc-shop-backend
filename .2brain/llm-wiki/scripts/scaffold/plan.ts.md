---
source: scripts/scaffold/plan.ts
source_sha256: f232427feeeaa633f0350f1ba077d7d2239416bbd28dbe2a6ed54c12bb456eff
context_sha256: adb47ae0a7f4bd3f0fa19d191dea7e1a350b7be858e857a010270ea3b0182a7c
generated_at: 2026-12-15T06:00:06.233018+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/plan.ts

## Purpose
Describes, as pure data, every file that scaffolding a new module will create: a list of repo-relative paths with unformatted content. Because it does no I/O, a unit test can assert the plan without touching a disk. The CLI is left with only the refusal check, the writes (after running Prettier) and the process calls.

## Key elements
- `PlannedFile` — `{ path, content }`. The path is repo-relative with forward slashes. The content is unformatted.
- `ScaffoldPlan` — `{ names, files }`: the module's `ModuleNames` and the files to create.
- `planModule(options, labelled = new Set())` — the main export. It derives names with `deriveNames(options.name, options.entity)` and concatenates the file groups below. `labelled` is the set of request fields that some dictionary already labels.
- `runtimeFiles` (internal) — files every module gets under `src/modules/<kebab>/`:
  - `module.yaml`, `module.ts`, `index.ts`, `model.ts`, `repository.ts`, `presenter.ts`, `routes.ts` and `factories.ts`
  - `services/` (`index`, `crud`, `actions`) and `domain/` (`index`, `rules`)
  - an English and an Italian locale file under `locales/`
  - five controllers: get-list, get-item, post, update and delete
- `declarationFiles` (internal) — the module's OpenAPI fragment, `authorization.yaml` and `authorization-roles.yaml`. When `options.audit` is set, it also adds the audit files.
- `auditFiles` (internal) — `rules.yaml`, `rules.schema.ts`, a generated rules file and `audit.ts`. The generated file is rendered up front with `renderGenerated`, exporting `<pluralCamel>AuditActions` as a `keyed-list` of the `audit` field. This lets the module compile before the first regenerate.
- `testAndDocumentFiles` (internal) — unit tests (routes, factories, domain), an integration service test, a contract test, and `docs/modules/<kebab>.md`.
- `collidingSchemas(names, taken)` — returns which of the module's contract schema names already appear in `taken`. The names checked are the entity name, the entity name followed by `Actions` or `Sort`, `<Plural>Response`, and the entity name wrapped as `Create<Entity>Request`, `Replace<Entity>Request` and `Update<Entity>Request`. The caller uses this to refuse a scaffold before any file is written.

## Relationships
- `names.ts` — `deriveNames` and the `ModuleNames` type supply every spelling used in paths and templates.
- `options.ts` — `ScaffoldOptions` supplies `name`, `entity`, `tier` and `audit`, plus the options passed to some templates.
- `templates-code.ts` — imported as `code`. It supplies the content for the runtime, authorization and audit files.
- `templates-contract.ts` — `openapiFragment(names, tier)` supplies the OpenAPI fragment.
- `templates-documentation-tests.ts` — imported as `documentation`. It supplies the tests and the docs page.
- `scripts/contracts/shared-rules-render.ts` — `renderGenerated` produces the content of the generated rules file.
- `apply.ts` — the writing side of the scaffolder. It consumes the plan; `apply.test.ts` covers that side.
- `plan.test.ts` — unit-tests the plan without a disk.

## Notes
- The plan covers only files inside the module folder (plus its docs page). Edits outside the folder belong to `registerModule`, not this file.
- Audit files are planned only when `options.audit` is true.
