---
source: src/infrastructure/config/shared-rules/generate-spec.ts
source_sha256: d96897a95b4dac8f4ddb7ea679a3b5fe09c807f8d5c66d2782aea9724e7306e3
context_sha256: 5e32dc29a374d19e73b9dd0f5fa5250a6c232e70e3b68bddb0744c41e8e8472d
generated_at: 2026-12-14T10:54:33.339232+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/generate-spec.ts

## Purpose
Defines the types that describe how a shared-rules YAML file becomes a committed `as const` TypeScript file, plus one Zod schema helper for the only list shape that needs it. It is read by the `regenerate` tooling, never at runtime. It uses relative imports only (see `load.ts`).

## Key elements
- `GenerateShape`: `'verbatim' | 'keyed-list'`. `verbatim` dumps the parsed data as an `as const` literal. `keyed-list` turns a list of `{ value, description }` into `{ KEY: 'value' }`, with one JSDoc per key.
- `GeneratedExport`: one exported constant, with `exportName`, `shape`, an optional `field` (the top-level YAML field it comes from; the whole document when absent) and a `description` used as its docblock.
- `GenerateSpec`: what a rules file generates. `out` is the repo-relative path of the committed generated TypeScript file, and `exports` is the ordered list of constants it holds.
- `KeyedEntry`: one `keyed-list` entry. `value` is the wire string, from which the key is derived. `description` is the key's docblock.
- `keyedListSchema(pattern)`: returns a `z.ZodType<KeyedEntry[]>`. The list must be non-empty and have unique values, every `value` must match `pattern`, and every `description` must be non-empty. Entries are strict objects.

## Relationships
- The generator scripts (`scripts/contracts/generate-shared-rule-schemas.ts` and `scripts/contracts/shared-rules-render.ts`) are the consumers of the spec types, per the module doc ("read by `regenerate`"). The render logic is covered by `tests/unit/scripts/contracts/shared-rules-render.test.ts`.
- The module-level `rules.schema.ts` files (`account`, `notes`, `users`, `webhooks`) and `audit-actions.ts` are the places where rules declare their spec and use `keyedListSchema` for list fields.
- `registry.ts` sits alongside it in `shared-rules/`.

## Notes
- The duplicate-value check in `keyedListSchema` uses Zod's deprecated `message` option, with an ESLint disable comment. The comment says moving every refine to `error` would be a separate sweep.
- The `@see` pointer is `docs/understand/shared-rules.md#_3-·-layout`.
