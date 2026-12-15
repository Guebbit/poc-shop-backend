---
source: scripts/tool.ts
source_sha256: b64b615db7e23f86a155e1189b33052595ebeb42e182eac336455b0eb149d744
context_sha256: eddc429054e727dce448fc090f0561aeb4a8ca8c3f159b65504d885330f1f308
generated_at: 2026-12-14T10:35:03.054002+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/tool.ts

## Purpose
The single runner for one-file operator scripts, invoked as `npm run tool -- <name> [args]` (e.g. `npm run tool -- config:check`). It maps tool names to script files, lists the available tools, and imports the chosen script so it runs with its own arguments.

## Key elements
- `TOOLS` — read-only map of tool name to repo-relative file path. The names are the old `npm run` script names (`reencrypt`, `config:check`, `access:bootstrap`, `zammad:setup`, `db:cache:clear`, `scenario:images`, and others). Files live under `scripts/ops`, `scripts/db`, `scripts/security`, `scenarios/tools`, and `src/modules/*/scripts`.
- `root` — repository root, resolved as one level above this file's directory.
- `summary(file)` — returns the first prose line of a file's leading `/** … */` docblock, skipping a `@module` tag. Returns an empty string if there is no docblock.
- `listing()` — builds the tool list, one line per tool as padded name plus summary. It includes only tools whose files exist on disk.
- Top-level dispatch, which runs on import and branches in this order:
  - **No name:** prints the tool list.
  - **Unknown name, or a file missing from this build:** prints an error with the list to stderr and exits 1.
  - **Second `--` right after the name:** prints a "Drop the extra --" error and exits 1.
  - **Otherwise:** removes the tool name from `process.argv`, then dynamically `import()`s the tool file. An import failure is logged and exits 1.

## Relationships
- `tests/unit/scripts/tool.test.ts` is the unit test for this runner.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is listed as a graph neighbor, but the file content shows no direct interaction with it.

## Notes
- Tools must work on import. The runner calls no exported function. It splices `process.argv` so the tool sees the same arguments as when it had its own `npm run` entry.
- The extra-`--` check exists for safety. Without it, `reencrypt -- --dry-run` would be parsed with `--dry-run` as a positional and would run for real.
- `scripts/security/*` and `scenarios/` are not shipped in every image or checkout. Their tools silently drop off the list and are treated as unknown if called.
- Adding a tool means adding an entry to `TOOLS`. The listed description comes from the first prose line of the tool file's docblock.
- The shebang is `#!/usr/bin/env tsx`, and `__dirname` is used to locate the root.
