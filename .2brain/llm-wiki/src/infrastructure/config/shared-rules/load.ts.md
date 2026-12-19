---
source: src/infrastructure/config/shared-rules/load.ts
source_sha256: 2e2c6fbf558cc1a3e995510a8a6dc333b28043284661c310999ba4df9c939f3e
context_sha256: f7c298d8d2f055317583733be966609a108955e8151af917bb0d6cd823afc797
generated_at: 2026-12-19T10:59:05.413619+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/load.ts

## Purpose
Loads a rule table shared by both backends from `shared/<folder>/<name>.yaml`, parses it, and validates it against a Zod schema. Loading happens once at boot, so a malformed file fails startup rather than a request. It uses relative imports only, because the logger reads its redaction lists through this module. The logger is on jest's `globalSetup` import chain, which runs outside path-alias resolution.

## Key elements
- `SharedRulesFolder`: type `'rules' | 'scenarios'`, the folders under `shared/` that hold schema-checked YAML.
- `loadSharedRules<T>(name, schema, folder = 'rules')`:
  - Reads `shared/<folder>/<name>.yaml` (`name` has no extension) and parses it with `yaml`'s `parse`.
  - Runs `schema.safeParse` on the result and returns the typed data. `T` is inferred from the schema via `z.infer`.
  - On a schema mismatch, throws an `Error` that names the file and includes `z.prettifyError` output for every issue.
  - A YAML syntax error is thrown by `parse` itself and names the line.
- `SHARED_DIRECTORY` (module-private): the repo-root `shared/` directory, built from `__dirname`.

## Relationships
- `scenarios/personas-schema.ts` and `scenarios/rate-limits.ts` match the `'scenarios'` folder option and probably supply the schemas that go with it.
- `src/infrastructure/adapters/log-scrub.ts` is on the logger side. The file header says the logger reads its redaction lists through this loader.
- `src/infrastructure/http/frontend-link.ts` and `src/modules/tax-rules/tests/unit/vat-rules.test.ts` are graph neighbors. The visible code shows no direct interaction with them. They likely consume or test rule tables loaded this way.

## Notes
- Data that types a literal union is not loaded here. It is generated into a committed `as const` file (see `generate-spec.ts`).
- `__dirname` is used instead of `import.meta.url`, for the same reason as `LOCALES_DIRECTORY` in `src/infrastructure/i18n/catalog.ts`.
- The read is synchronous (`readFileSync`), which is acceptable because it runs at boot.
- Keep imports relative. Path aliases would break the jest `globalSetup` chain.
- More detail is in `docs/understand/shared-rules.md`, section "how it loads".
