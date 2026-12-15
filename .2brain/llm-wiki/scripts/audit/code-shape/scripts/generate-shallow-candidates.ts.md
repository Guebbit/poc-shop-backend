---
source: scripts/audit/code-shape/scripts/generate-shallow-candidates.ts
source_sha256: d9b559b9dafcb76de2c2bbccae0b9813cf31db2c00aa9abecbf07858328a1f8d
context_sha256: d86066d1569fb789289fadfc934ca4c3f7d6a8a70b8ff31de5add3c8e1abf7fe
generated_at: 2026-12-14T10:12:19.950806+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/code-shape/scripts/generate-shallow-candidates.ts

## Purpose
A `tsx` CLI entry point that runs the `code-shape` audit's shallow-candidate analysis over the repo and writes the result to `<out>/shallow.json`, where `<out>` is the run's report folder. It is kept separate from `./shallow-candidates.ts` so that file's counting logic can be unit-tested without triggering this script's side effects.

## Key elements
- **Usage**: `npm run audit:shallow -- --out <dir> [path...]`. Positional arguments are repo-relative path prefixes.
- `DEFAULT_SCOPE`: `src`, `scripts`, `scenarios`, `tests/support`. It is used when no paths are given.
- `--out` parsing: finds `--out` in `process.argv` and throws a usage error if it is missing. `scopeArguments` is the remaining arguments after `--out <dir>` is removed.
- `OUTPUT`: `<REPO_ROOT>/<out>/shallow.json`.
- `program`: the whole project as one TypeScript program, built from `tsconfig.json` via `ts.parseJsonConfigFileContent` so the checker can resolve every import.
- `report`: the result of `findShallowCandidates(program, REPO_ROOT, scope)`.
- Output: creates the output directory, writes `{ scope, ...report }` as pretty-printed JSON, and logs counts for `smallAndRare`, `passThroughs`, `optionalNeverPassed` and `lazyFiles`, plus the relative output path.

## Relationships
- Imports `findShallowCandidates` from `./shallow-candidates`. That module does the analysis, and this file only drives it.
- Imports `REPO_ROOT` from `scripts/modules-on-disk.ts`. It uses it as the base for locating the TypeScript config, resolving the program, and resolving the output path.

## Notes
- All work runs at module top level, so importing this file runs the audit.
- The `--out` flag is mandatory. The comments cite `scripts/audit/RULES.md` (rules 1 and 4): the audit writes only to the report folder.
- `--out` is resolved against `REPO_ROOT`, not the current working directory.
- The scope paths are not checked against the filesystem here. They are passed straight to `findShallowCandidates`.
