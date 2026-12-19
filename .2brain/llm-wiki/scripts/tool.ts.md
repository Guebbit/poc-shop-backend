---
source: scripts/tool.ts
source_sha256: 4b3f9752fab19fa3a4d62cde87522f74d9009ebb272b4039684a8927468e963e
context_sha256: eddc429054e727dce448fc090f0561aeb4a8ca8c3f159b65504d885330f1f308
generated_at: 2026-12-19T10:46:46.789309+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/tool.ts

## Purpose
The single runner for the repository's one-file operator scripts, invoked as `npm run tool -- <name> [args]` (e.g. `npm run tool -- config:check`). With no name it lists the available tools, each with the first prose line of its file's header. An unknown name prints the same list and exits non-zero.

## Key elements
- `TOOLS` — a `ReadonlyMap` from tool name to file path relative to the repo root. The names are the old `npm run` script names. Entries include `reencrypt`, `config:check`, `access:bootstrap`, `tax-rules:bootstrap`, `zammad:setup`, `zammad:replay-erasures`, `ops:reapply-erasures`, `refresh:breached-passwords`, `security:zammad-advisories`, `db:cache:clear`, `scenario:images` and `scenario:tls`.
- `root` — the repo root, resolved as the parent of `scripts/`.
- `summary(file)` — reads a file's leading `/** … */` docblock and returns its first non-empty line that isn't `@module`. It returns `''` if there is no docblock.
- `listing()` — builds one line per tool: the padded name, then its summary. It only includes tools whose file exists on disk.
- Top-level dispatch, which runs on import with these cases:
  - **No name:** prints the tool list.
  - **Unknown name, or a file missing from this build:** prints an error and the list, then exits 1.
  - **A second `--` right after the name:** prints an error and exits 1.
  - **Otherwise:** removes the tool name from `process.argv` and dynamically `import()`s the tool's file. A rejected import is logged and exits 1.

## Relationships
- `tests/unit/scripts/tool.test.ts` is the unit test for this runner.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is also listed as a graph neighbor, but the file content shows no direct interaction.
- The tool files it dispatches to are not graph neighbors. They live in `scripts/ops/`, `scripts/db/`, `scripts/security/`, `scenarios/tools/`, and module scripts under `src/modules/{access,tax-rules,account}/scripts/`.

## Notes
- Tools do their work when imported and parse their own flags from the process arguments. The runner splices its own tool name out of the arguments so each tool sees what it saw when it had its own `npm run` entry.
- `scripts/security/*` and `scenarios/` are not shipped in every image or checkout. Tools whose files are absent are left off the list and treated as unknown.
- npm strips only the first `--`. A second one would make the argument parser treat later flags as positionals, so `reencrypt -- --dry-run` would run for real. The runner refuses this case.
- Adding a tool means adding an entry to `TOOLS`. The tool's file should open with a docblock so the listing has a summary line.
- The shebang is `#!/usr/bin/env tsx`. The file uses `__dirname` and `import()`, and a comment notes the tool runs on import exactly as `tsx <file>` did.
