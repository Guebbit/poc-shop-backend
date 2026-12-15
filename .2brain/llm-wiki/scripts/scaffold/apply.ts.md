---
source: scripts/scaffold/apply.ts
source_sha256: 97bf03434291bceb337cb49421e27b1b8dcb6866fd815bed1835ee34692a979e
context_sha256: 8dc8ebc8ce0fbce09722af527f3fa3b785dbd874706e6f5344f2c537ad0db835
generated_at: 2026-12-14T10:29:51.511499+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/apply.ts

## Purpose
The I/O half of the module scaffolder. It refuses when the target module already exists or its schema names collide, collects names already taken on disk, and then writes the planned files. All decisions live in the pure sibling files. This file only touches the disk, under a caller-supplied `root`, so tests can point it at a scratch directory.

## Key elements
- `applyScaffold(root, options, formatText)`: Builds a plan with `planModule(options, labelledFields(root))` and runs `refusalsFor`. If there are any problems it throws one `Error` with the reasons joined by newlines, and writes nothing. Otherwise it writes each planned file in order and returns the `ScaffoldPlan`.
- `refusalsFor(root, plan)`: Exported. Returns a list of human-readable refusals, which is empty when the scaffold can go ahead. It checks:
  - `src/modules/<kebab>/` already exists.
  - `docs/modules/<kebab>.md` already exists.
  - Schema names that collide with those in other modules' contracts. This uses `collidingSchemas`, and the message suggests `--entity <Name>`.
- `takenSchemaNames(root)` (private): Collects every schema name declared in the `components.schemas` of each module's contract fragment under `src/modules`.
- `labelledFields(root)` (private): Collects the keys of `validation.attributes` from the shared English dictionary and from each module's own English dictionary. `validation` and `attributes` may each be absent. This tells the planner which request fields already have labels.
- `writePlanned(root, relative, content, formatText)` (private): Creates the parent folder, formats the content, and writes the file.

## Relationships
- `./plan`: supplies `planModule`, `collidingSchemas` and the `ScaffoldPlan` type.
- `./options`: supplies the `ScaffoldOptions` type.
- `./format-text`: supplies the `FormatText` type. The formatter is injected, never imported as an implementation.
- `../modules-on-disk` (`modulesWith`): finds the modules that have a given file.
- `../contracts/fragments` (`readModuleFragment`): reads a module's contract fragment to get its schema names.
- `scaffold-module.ts`: a neighbor in the graph. Its link to this file is not visible here.
- `tests/unit/scripts/scaffold/apply.test.ts`: tests this file against a scratch root.
- `tests/unit/scripts/mutation/ci/waves.test.ts`: related through the graph. The nature of the link is not visible here.

## Notes
- `formatText` is deliberately a required parameter with no default. This keeps the file from loading Prettier itself, and a test can pass an identity function.
- The refusal check happens before any write, so a refusal leaves the disk untouched. A failure partway through writing, however, can leave some files already written.
- The schema scan covers only modules that have a contract fragment. The label scan covers the shared dictionary plus each module's own dictionary.
