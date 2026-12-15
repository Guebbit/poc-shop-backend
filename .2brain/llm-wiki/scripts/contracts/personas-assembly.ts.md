---
source: scripts/contracts/personas-assembly.ts
generated_at: 2026-12-15T05:57:57.586649+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/personas-assembly.ts

## Purpose
Builds the text of `shared/scenarios/personas.generated.yaml` by splicing per-module `personas.yaml` fragments into the root file. It is pure (reads files, writes nothing), so a test can run it over a scratch tree. The script that writes the output files is `./personas-bundle`. Splicing is done as text rather than by parsing and re-serializing, so every authored byte survives, including comments and Prettier's layout of the `state:` maps.

## Key elements
- `PERSONA_NAMES_FILE`: constant `'scenarios/persona-names.generated.ts'`, the generated list of account names, relative to the repo root.
- `PersonaSources`: input type with `rootFile` (the root YAML) and `modulesRoot` (a `src/modules` directory, real or scratch).
- `AssembledPersonas`: result type with `text` (the merged file), `names` (every account in file order, which is the demo's seeding order) and `moduleNames` (the accounts that modules contributed, in file order).
- `assemblePersonas({ rootFile, modulesRoot })`: the main function.
  - It reads the root file into lines.
  - For each module that has a `personas.yaml`, it finds each account block and reads the `after: <account>` line that must open the block.
  - It inserts the block, minus its `after:` line, at the end of the anchor account's block.
  - It prepends `GENERATED_HEADER`, parses the result with `yaml`, and returns the account names.
- `accountBlocks` (internal): finds each account by matching a 4-space-indented `name:` line. Each block is a `[start, end)` line range that ends where the next block starts. The last block stops before trailing blank lines.
- `ACCOUNT_LINE`, `AFTER_LINE`, `GENERATED_HEADER` (internal): the two line-matching regexes and the "do not edit" notice at the top of the output.

## Relationships
- `./personas-bundle` is the caller that writes the generated files. `tests/unit/scripts/contracts/personas-bundle.test.ts` covers it.
- `../modules-on-disk` supplies `modulesWith(modulesRoot, 'personas.yaml')`, which lists the modules that have a fragment. A deleted module drops out with its fragment, so no list is kept by hand.
- `../prune-stray-generated` and its test are graph neighbors of this file. The visible code does not show how they interact with it.

## Notes
- Errors are thrown with a `[personas] <file>:` prefix in three cases:
  - a block does not open with `after:`;
  - an account name is declared twice;
  - an `after` target is not declared by anyone.
- Each fragment block is inserted after the blocks already merged. A later block can therefore anchor on an account that an earlier module added, but only if that module was processed first.
- The `after:` line is expected at exactly 8 spaces of indent, on the line right after the account name. The line is dropped from the output.
- The final `parseYaml` call checks that the merged text is valid YAML. Its `as` cast narrows the `any` result to the shape the root file has, with no runtime validation of that shape.
