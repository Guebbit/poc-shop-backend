---
source: scripts/contracts/authorization-assembly.ts
generated_at: 2026-12-14T10:14:28.093788+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/authorization-assembly.ts

## Purpose
Builds the text of `shared/authorization-keys.generated.yaml` from a root residual file plus one fragment per module (and a kernel/`core` fragment). It is pure (reads files, returns a string) so tests can run it over a scratch tree; the script that writes the file is `./authorization-bundle`. It splices fragments as **text**, not through the YAML AST (unlike `asyncapi-bundles.ts`), so every authored byte is preserved. That matters because the PHP twin reads the same file.

## Key elements
- `assembleAuthorizationKeys(sources)` — the only export. Reads the root file, verifies it contains three marker comments, orders sections, collects each fragment's blocks, and returns the assembled YAML text.
- `AuthorizationSources` — input interface: `rootFile`, `kernelFile`, `modulesRoot`, and `preferred` (historical section order).
- Markers in the root file: `# %AUTHORIZATION_ACTIONS%`, `# %AUTHORIZATION_RULES%`, `# %AUTHORIZATION_SETS%`. They are YAML comments, so the root still parses as one document. Actions go after the root's last `actions:` item. The assembler emits the `rules:` and `sets:` headings itself.
- `fragmentBlocks(file, section)` — reads a fragment and returns its actions, rules and sets as raw text with headings stripped. It throws if the fragment is missing, or if any of its rules or sets declare a `module` other than the folder it lives in.
- `actionEntries(file, text, declared)` — splits an `actions:` block into one entry per `- verb` item, keeping the comment lines above each item. It throws on any other line, on a dangling comment, or if the items differ from the verbs the YAML parser read.
- `joinActions(blocks)` — merges verbs across fragments in section order. A verb repeated with identical text is kept once. A verb repeated with different text throws, naming both files.

## Relationships
- `./fragments` — `readAuthorizationFragment` parses each fragment so the text splice can be cross-checked (`module` attribution, declared action verbs).
- `./section-order` — `orderSections` applies the `preferred` order, with extras appended.
- `../modules-on-disk` — `modulesWith(modulesRoot, 'authorization.yaml')` discovers which modules have a fragment. `core` is always added.
- `./authorization-bundle` — the script that calls this function and writes the output file. Its test, `tests/unit/scripts/contracts/authorization-bundle.test.ts`, covers it.
- `./asyncapi-bundles` — the sibling bundler that merges via the YAML AST. This file is the text-splice counterpart.

## Notes
- Modules are discovered from disk, so a deleted module's fragment drops out of the bundle with no hand-maintained list.
- The `core` section is checked against `module: core`, like any module.
- A fragment's `actions:` block runs up to the line before `rules:`. The `sets:` heading is optional.
- Trailing newlines are trimmed from each block, and blocks are joined with blank lines. Sets from fragments that have none are filtered out.
- A missing marker in the root file throws.
