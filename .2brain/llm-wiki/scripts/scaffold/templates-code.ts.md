---
source: scripts/scaffold/templates-code.ts
source_sha256: be05b9d444ce18640a8d69844c1f853b9639c41a121acab7610a5adb54edb29e
context_sha256: 42607f272025214aabc42027eacd18d4fe0f1f8da790a8ec69f1615ce525f874
generated_at: 2026-12-14T10:31:21.123404+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/templates-code.ts

## Purpose
Holds the runtime files of a scaffolded module as plain template literals. The generated module is a small admin collection modelled on the `notes` module's core: a name and optional notes, with list / create / replace / patch / delete behind one permission gate. Each generated file opens with a header giving its role in any module and then what it does in this one. Prettier reformats the output, so the templates favour readability over final layout.

## Key elements
- `moduleYaml(options)`: builds `module.yaml` with the summary (single quotes escaped), `subdomain: generic`, a `tier:` tag and empty `dependsOn`.
- `moduleManifest(names)`: the manifest the registry imports. It mounts one router at `names.basePath`, sets `personalData: 'none'`, and points `locales` at the module's `locales` directory.
- `localeFile(locale, labelled)`: JSON `validation.attributes` dictionary for `en` or `it`. It labels `name` and `notes` (from `FIELD_LABELS`), skipping any field already in `labelled`.
- `barrel(names)`: the public barrel. It re-exports `./services` and `./domain`, and the types from `./model`.
- `auditEntries(names)`: the four audit actions as data (`admin.<entitySnake>.viewed|created|updated|deleted`), each with a description.
- `rulesYaml(names)`: `rules.yaml` with an `audit:` list built from `auditEntries`.
- `rulesSchemaFile(names)`: a `String.raw` template for the rules schema. It contains a zod `rulesSchema` and a `rulesGenerate` spec that names a generated output file inside the module's directory and exports `<pluralCamel>AuditActions`.
- `auditFile(names)`: augments `AuditActionMap` in `@infrastructure/observability/audit` with the module's actions.
- `authorizationYaml(names)`: one tenant-scoped rule per entry in `RULE_ACTIONS` (using the private `describeAction` for descriptions), plus one permission set named by `permissionSetName`.
- `authorizationRolesYaml(names)`: grants that set to `admin`.
- `modelFile(names)`: the Mongoose schema and model, with `name` (required) and `notes` fields, timestamps, a `createdAt: -1` index, an `<Entity>Row` type and a serialization transform.
- `repositoryFile(names)`: the repository built on `createRepository` from `@infrastructure/persistence/create-repository`. It adds nothing beyond plain CRUD and a search over name and notes. The visible content cuts off partway through this template.

## Relationships
- `names.ts`: supplies the `ModuleNames` type that every template takes, plus `RULE_ACTIONS` and `permissionSetName`.
- `options.ts`: supplies `ScaffoldOptions`, used by `moduleYaml` for `summary` and `tier`.
- `plan.ts`: not imported here, and the visible portion shows no reference to it. It is a graph neighbor, presumably the consumer of these generators.
- `tests/cross-cutting/guarded-steps-stay-unpublished.test.ts`: a related test. The visible portion shows no direct link to it.

## Notes
- Generated comments must avoid backticks, since backticks would need escaping inside the template literals. `rulesSchemaFile` uses `String.raw` to keep its regex backslashes intact.
- Generated headers link to `docs/...` anchors built from `names.kebab`.
- `describeAction` is declared as a `const` after `authorizationYaml`. This works because it is only called when that function runs.
- `localeFile` leaves a label to the module that already claims it. A field's label is therefore owned by one module.
- `auditEntries` derives the singular noun by stripping a trailing `s` from `names.words`.
