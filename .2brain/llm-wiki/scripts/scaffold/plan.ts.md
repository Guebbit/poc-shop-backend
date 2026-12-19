---
source: scripts/scaffold/plan.ts
generated_at: 2026-12-19T10:44:58.638182+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/plan.ts

## Purpose
Describes, as pure data, which files scaffolding a new module will create. It returns a list of repo-relative paths with unformatted content. A unit test can therefore assert the plan without touching a disk. The CLI only has to do the refusal check, the writes and the process calls.

## Key elements
- `PlannedFile`: one file to create, with `path` (repo-relative, forward slashes) and `content`. The CLI runs Prettier over the content before writing.
- `ScaffoldPlan`: the result, holding the module's `names` (`ModuleNames`) and the `files` array.
- `planModule(options, labelled = new Set())`: the main export. It derives names with `deriveNames(options.name, options.entity)` and concatenates the file groups below. It plans only files inside the module folder, plus the test files and a docs page under `docs/modules/`. Edits outside the folder belong to `registerModule`.
- `collidingSchemas(names, taken)`: returns which of the module's schema names already exist in `taken`, the set of schema names declared in existing contract fragments. The names checked are the entity name, its `Actions` and `Sort` variants, the plural name with a `Response` suffix, and the `Create`, `Replace` and `Update` request schemas for the entity. An empty result means the plan is safe. This lets a scaffold be refused before any file is written.
- Internal group builders:
  - `runtimeFiles`: `module.yaml`, `module.ts`, `index.ts`, model, repository, presenter, services (`index`, `crud`, `actions`), domain (`index`, `rules`), routes, factories, `en`/`it` locale JSON, and five controllers (get list, get item, post, update, delete).
  - `declarationFiles`: the OpenAPI fragment, `authorization.yaml` and `authorization-roles.yaml`. It adds the audit files when `options.audit` is set.
  - `auditFiles`: a rules YAML, a rules schema file, a generated rules file and `audit.ts`.
  - `testAndDocumentFiles`: unit tests (routes, factories, domain), an integration service test, a contract API test, and the docs page.

## Relationships
- `names.ts`: `deriveNames` and the `ModuleNames` type supply every path and identifier spelling.
- `options.ts`: provides the `ScaffoldOptions` type. `tier`, `audit` and the CRUD options affect which content is generated.
- `templates-code.ts`: supplies the content for the runtime, authorization, rules and audit files.
- `templates-contract.ts`: `openapiFragment(names, tier)` produces the module's OpenAPI fragment.
- `templates-documentation-tests.ts`: supplies the smoke tests and the docs page.
- `scripts/contracts/shared-rules-render.ts`: `renderGenerated` produces the generated rules file now, so the module compiles before the first regenerate.
- `apply.ts` and `tests/unit/scripts/scaffold/apply.test.ts`: the apply side consumes the plan. `apply.ts` does the writing and refusal. This page does not show how it calls the plan.
- `tests/unit/scripts/scaffold/plan.test.ts`: the unit test for this module.

## Notes
- `labelled` defaults to an empty set. It is passed only to the locale files, which use it for request fields that a dictionary already labels.
- The generated rules file content is rendered from the audit entries, with the export named `<pluralCamel>AuditActions` and the field `audit`.
