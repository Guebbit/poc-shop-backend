---
source: scripts/contracts/authorization-assembly.ts
generated_at: 2026-12-19T10:38:15.306584+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/authorization-assembly.ts

## Purpose
Builds the text of `shared/authorization-keys.generated.yaml` from a root residual file plus one `authorization.yaml` fragment per module (and a kernel/`core` fragment). It is pure, so tests can run it against a scratch tree. The script that writes the file is `./authorization-bundle`. It splices fragments as raw text rather than merging them through the YAML AST (unlike `asyncapi-bundles.ts`). That keeps every authored byte intact, which matters because the PHP twin also reads the file.

## Key elements
- `assembleAuthorizationKeys(sources)`: the only export. It reads the root file and checks that it contains the three markers. It then orders the sections (all modules that have an `authorization.yaml`, plus `core`), reads each fragment, and returns the assembled text. Actions are spliced at `# %AUTHORIZATION_ACTIONS%`. Rules go under a `rules:` heading at `# %AUTHORIZATION_RULES%`, and sets under a `sets:` heading at `# %AUTHORIZATION_SETS%`.
- `AuthorizationSources` (exported interface): `rootFile`, `kernelFile`, `modulesRoot` (a `src/modules` dir or a test scratch tree), and `preferred` (historical section order).
- `fragmentBlocks(file, section)`: reads one fragment and returns its `actions` map, `rules` text and `sets` text, each with its heading stripped. It throws if the fragment is missing. It also throws if any rule or set declares a `module:` other than the fragment's own section.
- `actionEntries(file, text, declared)`: splits an `actions:` block into one entry per `- verb` item, keeping the comment lines above each item with it. It throws on stray lines, on a trailing comment with no verb, or when the items differ from the verbs the YAML parser read.
- `joinActions(blocks)`: merges verbs across fragments in section order. A verb declared identically in two fragments is kept once. A verb with different reasons throws an error naming both files.
- Markers and regexes: `RULES_MARKER`, `SETS_MARKER`, `ACTIONS_MARKER`, `SETS_HEADING`, `ACTIONS_BLOCK` and `ACTION_ITEM`. These are internal and not exported.

## Relationships
- `./fragments`: `readAuthorizationFragment` parses each fragment. Its `rules`, `sets` and `actions` are used to check module attribution and to cross-check the text-extracted verbs.
- `./section-order`: `orderSections(preferred, found)` puts `preferred` sections first and appends the rest.
- `../modules-on-disk`: `modulesWith(modulesRoot, 'authorization.yaml')` finds which modules have a fragment.
- `./authorization-bundle`: the writer script that calls this module (the file header says so).
- `./asyncapi-bundles`: the contrasting approach. It merges channel maps through the YAML AST, while this file splices text.
- `tests/unit/scripts/contracts/authorization-bundle.test.ts`: covers this module and runs it over scratch trees.

## Notes
- The root file must contain all three marker comments. They are YAML comments, so the root still parses as one document. A missing marker throws.
- A module deleted from the tree drops out together with its fragment, because nothing lists modules by hand.
- Fragments are split on `^sets:` and the leading `rules:` line is stripped. The `actions:` block is found by a regex that runs up to the next `rules:` line, so a fragment needs a `rules:` heading to be parsed.
- Error messages are prefixed `[authorization]`.
- The module attribution check is described as the fail-closed guard behind the "never outlive its module" guarantee.
- Line endings are handled as `\r?\n` when parsing fragments, but the output is joined with `\n`.
