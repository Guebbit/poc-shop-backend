---
source: scripts/scaffold/options.ts
source_sha256: cca03b8f0783424792767b3785e6c02cc871ddc05c4d2009868d04b5b0550860
context_sha256: 10dfe2c01632dcd97e8f0f7aced89a206fc98e18f25a01a1dafb7f55dae2dc50
generated_at: 2026-12-19T10:44:43.914750+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/options.ts

## Purpose
Parses the `scaffold:module` command line into a typed option set. It is pure: `argv` goes in, and either options or a refusal comes out. The CLI's I/O layer can therefore stay a thin shell around it.

## Key elements
- `ScaffoldOptions`: the parsed result.
  - `name`: the folder name.
  - `entity?`: an explicit record type name.
  - `tier`: `'core'` or `'shop'`. This is `Tier` from the docs module descriptor with `'empty'` excluded.
  - `summary`: one sentence for the docs index.
  - `audit`: whether to emit `audit.ts` and record actions.
  - `regenerate`: whether to run `regenerate --no-sync` afterwards.
- `USAGE`: the help text, printed on a refusal. It documents `<name>`, `--entity`, `--tier`, `--summary`, `--no-audit` and `--no-regenerate`.
- `ParseRefusal`: `{ error: string }`, a printable reason the arguments were rejected.
- `parseArguments(argv)`: returns `ScaffoldOptions | ParseRefusal`. Checks run in this order:
  1. A name is required.
  2. No extra positional arguments are allowed.
  3. The name must pass `isValidModuleName`.
  4. `--entity`, if given, must pass `isValidEntityName`.
  5. `--tier` must be `core` or `shop`.
- `isRefusal(result)`: a type guard that checks for an `error` key.
- `valueAfter` (internal): reads the value after a flag. It returns `undefined` if the flag is last or the next token starts with `--`.

## Relationships
- Imports `isValidModuleName` and `isValidEntityName` from `names.ts` to validate input.
- Imports the `Tier` type from `scripts/docs/module-descriptor.ts`.
- The other scaffold modules (`apply.ts`, `plan.ts`, `scaffold-module.ts`, `templates-code.ts` and `templates-documentation-tests.ts`) are graph neighbors of this file. The file itself only shows that it exports the options type and parser. `scaffold-module.ts` is presumably the CLI shell that calls the parser and `isRefusal`, but that isn't visible here.
- `options.test.ts` covers this file. `apply.test.ts` and `plan.test.ts` are also neighbors.

## Notes
- Defaults:
  - `tier` is `core`.
  - `summary` is `TODO: one sentence on what <name> is for.`
  - `audit` and `regenerate` are on unless `--no-audit` or `--no-regenerate` is passed.
- Positional detection skips any argument that starts with `--`. It also skips the token right after `--entity`, `--tier` or `--summary`.
- Flag values are looked up with `argv.indexOf`, so only the first occurrence of a flag counts.
- A flag value that starts with `--` is treated as missing, so the default applies instead.
- An unknown `--flag` is silently ignored and is not reported as an error.
- The module-name refusal message says digits are refused because a permission key is letters and dots only.
