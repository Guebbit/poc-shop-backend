---
source: scripts/scaffold/options.ts
source_sha256: cca03b8f0783424792767b3785e6c02cc871ddc05c4d2009868d04b5b0550860
context_sha256: 10dfe2c01632dcd97e8f0f7aced89a206fc98e18f25a01a1dafb7f55dae2dc50
generated_at: 2026-12-14T10:30:17.477183+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/options.ts

## Purpose
Parses the module scaffolder's command line (`npm run scaffold:module -- <name> [options]`) into a typed `ScaffoldOptions` object, or into a refusal with a printable reason. It is pure (`argv` in, result out), so the CLI's I/O layer can stay a thin shell around it.

## Key elements
- `ScaffoldOptions`: the parsed option set.
  - `name`: the folder name.
  - `entity?`: an explicit record type name.
  - `tier`: `core` or `shop`, typed as `Exclude<Tier, 'empty'>`.
  - `summary`: one sentence for the docs index.
  - `audit`: whether to emit `audit.ts` and record actions.
  - `regenerate`: whether to run `regenerate --no-sync` afterwards.
- `ParseRefusal`: `{ error: string }`, the reason the arguments are unusable.
- `USAGE`: the help text printed on a refusal. It documents `<name>`, `--entity`, `--tier`, `--summary`, `--no-audit` and `--no-regenerate`.
- `parseArguments(argv)`: returns `ScaffoldOptions | ParseRefusal`.
- `isRefusal(result)`: a type guard that checks for an `error` key.
- `valueAfter` (not exported): reads the value following a flag. It returns `undefined` if the flag is last or the next token starts with `--`.

## Relationships
- Imports `isValidModuleName` and `isValidEntityName` from `names.ts` to validate the name and the `--entity` value.
- Imports the `Tier` type from `scripts/docs/module-descriptor.ts`.
- The `ScaffoldOptions` shape is the input contract for the other scaffold modules in the neighbor list: `plan.ts`, `apply.ts`, `scaffold-module.ts` and the two template files. Their code is not shown here, so the exact usage is not confirmed.
- Tested by `tests/unit/scripts/scaffold/options.test.ts`. `plan.test.ts` and `apply.test.ts` also sit near it in the graph.

## Notes
- Defaults:
  - `tier` is `core`.
  - `audit` and `regenerate` are `true`; the `--no-*` flags turn them off.
  - `summary` is the placeholder `TODO: one sentence on what <name> is for.`
- Validation:
  - Exactly one positional argument is allowed. A missing name gives "A module name is required." and extra positionals are refused.
  - The module name must be lower-case letters separated by single hyphens. Digits are refused because a permission key is letters and dots only.
  - `--entity` must be PascalCase.
  - `--tier` must be `core` or `shop`.
- Flag values are looked up with `argv.indexOf`, so the first occurrence wins. A flag with a missing value, or whose next token starts with `--`, is treated as absent. For `--tier` and `--summary` that falls back to the default. For `--entity` it means no entity is set.
- Positional detection skips tokens starting with `--` and the token right after `--entity`, `--tier` or `--summary`. Unrecognized `--` flags are silently ignored rather than refused.
