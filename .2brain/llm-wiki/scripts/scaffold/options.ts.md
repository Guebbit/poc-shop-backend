---
source: scripts/scaffold/options.ts
source_sha256: cca03b8f0783424792767b3785e6c02cc871ddc05c4d2009868d04b5b0550860
context_sha256: 10dfe2c01632dcd97e8f0f7aced89a206fc98e18f25a01a1dafb7f55dae2dc50
<<<<<<< HEAD
generated_at: 2026-12-14T10:30:17.477183+00:00
=======
generated_at: 2026-12-19T06:07:13.935152+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/options.ts

## Purpose
<<<<<<< HEAD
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
=======
Parses the `scaffold:module` command line into a typed option set. It is pure: `argv` goes in, and either options or a refusal comes out. This keeps the CLI's I/O layer a thin shell around it.

## Key elements
- `ScaffoldOptions`: the parsed result, with these fields:
  - `name`: the folder name.
  - `entity?`: an explicit record type name.
  - `tier`: `'core'` or `'shop'`, taken from `Tier` minus `'empty'`.
  - `summary`: one sentence for the docs index.
  - `audit`: whether to emit `audit.ts` and record actions.
  - `regenerate`: whether to run `regenerate --no-sync` afterwards.
- `USAGE`: the usage text, printed on a refusal.
- `ParseRefusal`: `{ error: string }`, the reason the arguments can't become options.
- `parseArguments(argv)`: returns `ScaffoldOptions | ParseRefusal`. Checks run in this order:
  - A module name is required.
  - No extra positional arguments are allowed.
  - The name must pass `isValidModuleName`.
  - `--entity`, if given, must pass `isValidEntityName`.
  - `--tier` must be `core` or `shop`.
- `isRefusal(result)`: a type guard that checks for an `error` key.
- `valueAfter` (not exported): returns the value after a flag. It returns `undefined` if the flag is last or the next token starts with `--`.

## Relationships
- Imports `isValidModuleName` and `isValidEntityName` from `names.ts` for validation.
- Imports the `Tier` type from `scripts/docs/module-descriptor.ts`.
- `ScaffoldOptions` is the input type for the other scaffold modules (`plan.ts`, `apply.ts`, `scaffold-module.ts` and the template files). `scaffold-module.ts` is the likely CLI entry point. Only the neighbor list shows this, not this file's content.
- `tests/unit/scripts/scaffold/options.test.ts` tests this file directly.

## Notes
- Flags are `--entity`, `--tier` and `--summary`, which take values, and `--no-audit` and `--no-regenerate`, which don't. Defaults are `tier: core`, `audit: true` and `regenerate: true`.
- If `--summary` is omitted, it defaults to `TODO: one sentence on what <name> is for.`
- Positional detection drops any token that starts with `--`. It also drops any token right after `--entity`, `--tier` or `--summary`, even when that token isn't a valid value.
- A flag with a missing value, such as a trailing `--tier`, is treated as absent, so the default applies. A value that begins with `--` is also ignored.
- Module names are lower-case letters separated by single hyphens. Digits are refused because permission keys are letters and dots only.
- Unknown `--` flags are silently ignored rather than refused.
>>>>>>> core
