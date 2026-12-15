---
source: src/infrastructure/config/shared-rules/load.ts
source_sha256: 2e2c6fbf558cc1a3e995510a8a6dc333b28043284661c310999ba4df9c939f3e
context_sha256: e41a025834a84fd7da6900b9b6c15df3b7fab7417cf2b38040e2169f7d942b8c
generated_at: 2026-12-14T10:55:08.536432+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/load.ts

## Purpose
Loads a YAML rule table shared by both backends from the repo-root `shared/` directory. Each file is parsed and validated against a Zod schema once, at boot. A malformed or non-conforming file therefore fails startup rather than a request.

## Key elements
- `loadSharedRules<T>(name, schema, folder = 'rules')`: reads `shared/<folder>/<name>.yaml`, parses it with `yaml`, and checks it with `schema.safeParse`. It returns the typed data. On a schema failure it throws an `Error` that names the file and includes `z.prettifyError` output for every issue. `yaml`'s `parse` throws on syntax errors, naming the line.
- `SharedRulesFolder`: type `'rules' | 'scenarios'`, the folders under `shared/` that hold schema-checked YAML.
- `SHARED_DIRECTORY` (private): the repo-root `shared/` path, resolved from `__dirname` with four `..` segments.

## Relationships
- `scenarios/personas-schema.ts` and `scenarios/rate-limits.ts` sit in the `scenarios` area. They are plausibly callers that pass their schemas here, probably with `folder: 'scenarios'`, but this file does not show that.
- `src/infrastructure/adapters/log-scrub.ts` is related through the logger: the module header says the logger reads its redaction lists through this loader.
- `src/infrastructure/http/frontend-link.ts` is a graph neighbor, but this file shows no direct interaction with it.

## Notes
- It uses relative imports only. The logger is on jest's `globalSetup` import chain, which runs outside path-alias resolution, so aliases would break there.
- It uses `__dirname` rather than `import.meta.url`, for the same reason as `LOCALES_DIRECTORY` in `src/infrastructure/i18n/catalog.ts`.
- Types come from `z.infer` on the supplied schema. Data that types a literal union is not loaded here. It is generated into a committed `as const` file (see `generate-spec.ts`).
- Further docs: `docs/understand/shared-rules.md#_4-·-how-it-loads`.
