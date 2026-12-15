---
source: scripts/contracts/personas-assembly.ts
generated_at: 2026-12-14T10:19:48.571335+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/personas-assembly.ts

## Purpose
Builds the text of `shared/scenarios/personas.generated.yaml` by splicing per-module `personas.yaml` fragments into a root file. It is pure (reads files, returns data, writes nothing), so tests can run it against a scratch tree. The script that writes the output files is `./personas-bundle`. Splicing is done as text rather than by parsing and re-serializing, so authored comments and Prettier's layout of the `state:` maps are preserved.

## Key elements
- `assemblePersonas({ rootFile, modulesRoot })`: the main function. Reads the root file, then for each module that has a `personas.yaml` (found via `modulesWith`), inserts each account block directly after the account named by its `after:` line. It prepends `GENERATED_HEADER`, parses the result with `yaml` to get account names, and returns an `AssembledPersonas`.
- `PersonaSources`: input type with `rootFile` (header, shared TOTP secret, accounts no module owns) and `modulesRoot` (a `src/modules` dir or a test scratch tree).
- `AssembledPersonas`: output type with `text` (the generated YAML), `names` (all accounts in file order, which is the demo seeding order) and `moduleNames` (accounts that came from modules, in file order).
- `PERSONA_NAMES_FILE`: constant, `scenarios/persona-names.generated.ts`, documented as the generated list of account names relative to the repo root. It is only exported here, not used in this file.
- `accountBlocks(lines)`: internal helper. Finds accounts by the `ACCOUNT_LINE` regex (4-space indent, name, bare colon) and returns each one's `[start, end)` line range. The last block stops before trailing blank lines.
- `GENERATED_HEADER`, `ACCOUNT_LINE`, `AFTER_LINE`: the "do not edit" notice and the two regexes that locate account and `after:` lines.

## Relationships
- `./personas-bundle` is the caller: it uses this module's output to write the generated files. `tests/unit/scripts/contracts/personas-bundle.test.ts` covers that script.
- `../modules-on-disk` supplies `modulesWith(modulesRoot, 'personas.yaml')`, which lists the modules that have a fragment. A module removed from the tree drops out with its fragment, so nothing lists modules by hand.
- `scripts/prune-stray-generated.ts` and its test are graph neighbors. This file does not import them, and its code shows no direct interaction.

## Notes
- A fragment is `accounts:` with one block per account. Each block must open with `after: <account>` on the line right after the account name, at an 8-space indent. That line places the block and is dropped from the output.
- It throws an `Error` naming the fragment file when:
  - a block lacks `after:`;
  - an account name is already declared, whether in the root or in an earlier fragment;
  - the `after:` target is not declared anywhere.
- Fragments are processed in the order `modulesWith` returns them. A block can anchor on an account an earlier fragment added, because the block list is recomputed on each lookup.
- The regexes assume the Prettier layout, with accounts at 4 spaces and `after:` at 8. Other indentation is not recognized.
- The `as` cast on the `parseYaml` result narrows its `any`. The structure is not validated beyond that.
- `parseYaml` is also the only check that the spliced text is valid YAML.
