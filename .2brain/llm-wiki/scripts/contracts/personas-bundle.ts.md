---
source: scripts/contracts/personas-bundle.ts
source_sha256: 2cb55994cd9f0da3a2ea9cfec4c8b0d37e446c6f47b8b5a4f0f64a56e3d85670
context_sha256: 0e0ff0cc33ba64b41992c15e0617163c531051c7eaf43415ac335c8bf194e3e6
generated_at: 2026-12-14T10:19:59.517020+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/personas-bundle.ts

## Purpose
A `tsx` script, run via `npm run regenerate`, that builds two generated files from the root persona file plus one fragment per module: `shared/scenarios/personas.generated.yaml` and a generated TypeScript names file located at `PERSONA_NAMES_FILE`. With `--check` it asserts that both files are not stale instead of writing them.

## Key elements
- `asList(name, entries)`: renders an exported `as const` string array as source text. It uses a single line when the line is 100 columns or fewer (or the list is empty), and otherwise puts one name per line, matching Prettier's output.
- Top-level `assemblePersonas({ rootFile, modulesRoot })` call: reads `shared/scenarios/personas.root.yaml` and the modules under `MODULES_ROOT`. It returns `text` (the merged YAML), `names` (all account names in order), and `moduleNames` (the names that modules contributed).
- First `writeOrCheck` call: writes or checks `personas.generated.yaml` using `text`.
- Second `writeOrCheck` call: writes or checks the file at `PERSONA_NAMES_FILE`. It contains a "GENERATED, do not edit" header and two exports, `PERSONA_NAMES` (every demo account in seed order) and `MODULE_PERSONA_NAMES` (accounts a module declares, in file order, which the root file does not list).

## Relationships
- `scripts/contracts/personas-assembly.ts`: provides `assemblePersonas` (the merge logic) and the `PERSONA_NAMES_FILE` path constant.
- `scripts/modules-on-disk.ts`: provides `REPO_ROOT` and `MODULES_ROOT`, used to locate the output files and the module fragments.
- `scripts/contracts/generated-file.ts`: provides `writeOrCheck`, which handles both writing and the `--check` staleness assertion. It is passed the content, the label `'its fragments'` and the fix command `'npm run regenerate'`.

## Notes
- `PERSONA_NAMES` is both a type and a list, so it cannot be read at run time. This is why the names are emitted as TypeScript code from the same assembly.
- The script has no exports. All the work runs at module top level when it is executed.
