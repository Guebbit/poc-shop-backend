---
source: tests/unit/scripts/scaffold/plan.test.ts
source_sha256: 5be11b184cadaa2cc907f04db2525c5071367a981544788619da9840f65a794f
context_sha256: e345c2349b7779e7b0c58c82c876577d35883adbe054474a1150bd8924ec90b9
generated_at: 2026-12-14T16:50:19.338297+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/scaffold/plan.test.ts

## Purpose
Unit tests for `planModule` and `collidingSchemas` from the scaffold planner. They pin down what a scaffold writes: the planned file list, the `--no-audit` switch, and the generated text that other checks consume (the generated module descriptor YAML the descriptor schema parses, the OpenAPI and authorization fragments, the audit rules, and the docs page).

## Key elements
- `OPTIONS` – the baseline `ScaffoldOptions` (`field-notes`, tier `core`, summary `"It's a note."`, audit on, no regenerate).
- `contentOf(options, file)` – helper that returns one planned file's content. It matches either a repo path or a path relative to the module folder, and throws if the file isn't planned.
- `labels(locale, labelled)` – helper that returns the parsed `locales/<locale>.json` from a plan built with a set of already-labelled fields.
- `describe('planModule')` – asserts:
  - the exact ordered list of 33 planned paths;
  - that only the missing field labels are emitted, in `en` and `it`;
  - that the module manifest (`module.ts`) registers the `locales` folder;
  - that every write stays inside the module folder or its docs page;
  - that `audit: false` drops `audit.ts`, the rules YAML, the pre-rendered rules file and all audit calls, while the CRUD service still takes `context: CallerContext`.
- `describe('the audit rules')` – the rules YAML lists 4 actions, and each appears in the pre-rendered rules file.
- `describe('the generated module.yaml')` – it parses against `moduleDescriptorSchema`, including for `--no-audit`. The apostrophe in the summary survives, `tags` is `['tier:core']` and `dependsOn` is `[]`.
- `describe('the generated declarations')`:
  - `authorization.yaml` has one rule per action (read, create, update, delete on `FieldNote`) bundled into a `FieldNoteManagement` set.
  - `openapi.yaml` has six operation ids and the `Replace`/`Update` request schemas. `FieldNote` requires `actions`, and `FieldNoteActions` requires `update` and `delete`.
  - The docs page has the `type: concept` / `audience: [developer]` front-matter.
  - The docs page keeps its section order: lead, module-graph marker, permissions marker, `## Read next`.
  - The docs page keeps the module-graph start and end markers.
- `describe('collidingSchemas')` – returns the planned schema names that another module already declares (`User`, `UserActions` for a `users` module), or `[]` when none do.

## Relationships
- `scripts/scaffold/plan.ts` – the code under test (`planModule`, `collidingSchemas`).
- `scripts/scaffold/options.ts` – provides the `ScaffoldOptions` type for the fixtures.
- `scripts/docs/module-descriptor.ts` – supplies `moduleDescriptorSchema`, used to check that the generated module descriptor YAML is valid.

## Notes
- The first line is a `citation-fixture` marker: the `docs/…` strings in the file are checker inputs, not real citations.
- `planModule`'s second argument is a `Set` of fields that some dictionary already labels. It controls which attributes the locale files emit.
- The pre-rendered rules file check compares against double-quoted values (`'${value}'` has its single quotes replaced with double quotes).
