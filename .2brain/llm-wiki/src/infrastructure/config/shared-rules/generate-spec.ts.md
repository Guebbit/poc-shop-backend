---
source: src/infrastructure/config/shared-rules/generate-spec.ts
source_sha256: d96897a95b4dac8f4ddb7ea679a3b5fe09c807f8d5c66d2782aea9724e7306e3
context_sha256: 3ae95af33b349f0d7a1cf0ab5d760de658038900aed2a5885138988b400389f5
generated_at: 2026-12-19T10:58:54.889481+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/generate-spec.ts

## Purpose
Defines the types a rules file uses to declare how it becomes a committed `as const` TypeScript file. It also provides the Zod schema helper for the one list shape that needs it, `keyed-list`. It is read by the `regenerate` tooling, not at runtime. It uses relative imports only (see `load.ts`).

## Key elements
- `GenerateShape`: `'verbatim' | 'keyed-list'`.
  - `verbatim` dumps the parsed data as an `as const` literal.
  - `keyed-list` turns a list of `{ value, description }` into `{ KEY: 'value' }`, with one JSDoc per key.
- `GeneratedExport`: describes one exported constant. Fields are `exportName`, `shape`, `description` (the constant's docblock), and optional `field`. `field` is the top-level YAML field the data comes from. When it is absent, the whole document is used.
- `GenerateSpec`: what a rules file generates. `out` is the repo-relative path of the committed generated TypeScript file, and `exports` is the ordered list of `GeneratedExport`.
- `KeyedEntry`: one `keyed-list` entry. `value` is the wire string, and the constant's key is derived from it. `description` becomes the key's docblock.
- `keyedListSchema(pattern)`: returns a `z.ZodType<KeyedEntry[]>`. The array must be non-empty. Each entry is a strict object whose `value` matches `pattern` and whose `description` is a non-empty string. Values must be unique, and a duplicate fails with the message `'a value is listed twice'`.

## Relationships
- The per-module `rules.schema.ts` files (account, notes, tax-rules, users, webhooks) are consumers. They use these types to declare their generation spec and presumably use `keyedListSchema` for list fields.
- `scripts/contracts/generate-shared-rule-schemas.ts` and `scripts/contracts/shared-rules-render.ts` are the generation-side scripts. The render script is covered by `tests/unit/scripts/contracts/shared-rules-render.test.ts`.
- `registry.ts` and `audit-actions.ts` sit alongside it in `shared-rules/`.

## Notes
- The file has only a type-only surface plus one schema helper. The code to render the files lives elsewhere.
- The `refine` carries an eslint-disable for the deprecated `message` option. Zod 4 still accepts it, and the comment says moving every `refine` to `error` is a separate sweep.
