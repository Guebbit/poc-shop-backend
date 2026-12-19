---
source: scripts/contracts/personas-assembly.ts
generated_at: 2026-12-19T10:41:01.146754+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/personas-assembly.ts

## Purpose
Builds the text of `shared/scenarios/personas.generated.yaml` by splicing the root file (`personas.root.yaml`) together with one `personas.yaml` fragment per module. It is pure (it reads files but writes nothing), so tests can run it over a scratch tree. The script that writes the output files is `./personas-bundle`.

## Key elements
- **`PERSONA_NAMES_FILE`**: the constant `'scenarios/persona-names.generated.ts'`, documented as the generated list of account names, relative to the repo root.
- **`PersonaSources`**: the input interface, with `rootFile` (the root file) and `modulesRoot` (a `src/modules` directory, real or scratch).
- **`AssembledPersonas`**: the result interface.
  - `text`: the merged file.
  - `names`: every account, in file order, which is the order the demo seeds them in.
  - `moduleNames`: the accounts that modules declared, in file order.
- **`assemblePersonas({ rootFile, modulesRoot })`**: the main function. It does the following:
  1. Reads the root file's lines.
  2. For each module that has a `personas.yaml`, finds the module's account blocks and splices each one into the root's lines directly after the account named by its `after:` line.
  3. Drops the `after:` line from the spliced block.
  4. Prepends `GENERATED_HEADER`.
  5. Parses the result with `yaml` to get the account names.
- **`accountBlocks`** (internal): finds each account's `[start, end)` line range. An account starts at a line matching `ACCOUNT_LINE` (a 4-space-indented key with nothing after the colon). A block ends where the next one starts, or before the file's trailing blank lines.
- **`GENERATED_HEADER`, `ACCOUNT_LINE`, `AFTER_LINE`** (internal): the "do not edit" notice and the two line-matching regexes.

## Relationships
- `./personas-bundle` is the caller that writes the generated files. `personas-bundle.test.ts` covers this behavior.
- `../modules-on-disk` supplies `modulesWith(modulesRoot, 'personas.yaml')`, which lists the modules that have a fragment. A deleted module therefore drops out without any manual list.
- `scripts/prune-stray-generated.ts` and its test appear as graph neighbors. The file itself shows no direct interaction with them.

## Notes
- Splicing is done as text, the same approach as `./authorization-assembly`. Comments and Prettier's layout of the `state:` maps are kept byte for byte.
- The blocks of a fragment are processed in order, and the root's blocks are re-scanned after every splice. A block can therefore follow an account that an earlier fragment block, or an earlier module, added.
- Every fragment block must have `after: <account>` on the line right after its name. Errors are thrown with a `[personas]` prefix and the fragment's file path:
  - a missing `after:`;
  - an account declared twice;
  - an `after` target that nobody declares.
- The `after:` line is only used for placement and is not written to the output.
- `moduleNames` is derived by filtering the parsed `accounts` keys, so it comes out in the final file order, not in the order the modules were processed.
- `ACCOUNT_LINE` and `AFTER_LINE` assume a fixed indentation (4 spaces for account names, 8 for `after:`). Files with other formatting will not match.
