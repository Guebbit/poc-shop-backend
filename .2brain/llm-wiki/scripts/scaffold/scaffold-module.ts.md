---
source: scripts/scaffold/scaffold-module.ts
source_sha256: 709600f71aca580391f1948fbbdfb7e8ab273da26f2f4b04ada610dc7f24fd60
context_sha256: f4a41b0ac7b09ce7baee53d169e0fa39c4ba11fd29f9268c191f1b32f56ace5f
generated_at: 2026-12-14T10:30:44.628880+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/scaffold-module.ts

## Purpose
CLI entry point for `npm run scaffold:module -- <name> [options]`. It creates a working module from the template (cut from the example module's core), writes the module folder and its docs page, and optionally runs `regenerate --no-sync` so generated types exist for the first compile. It also prints the decisions it deliberately does not make for the author.

## Key elements
- `OPEN_DECISIONS`: list of messages printed after a successful run. They cover:
  - `personalData` defaulting to `"none"`.
  - Only the admin role holding the new permission set.
  - No rate limits declared.
  - TODOs left in `module.yaml`, `module.ts` and `docs/modules/<name>.md`.
- `main(argv)`: the orchestration function, which returns the process exit code.
  1. Parses the arguments. On a refusal it prints the error plus `USAGE` and returns 1.
  2. Calls `applyScaffold(REPO_ROOT, options, formatWithRepoConfig)`. If that throws, it logs `[scaffold] refused:` with the message and returns 1.
  3. Logs how many files were written and that the module's kebab-case name was registered.
  4. If `options.regenerate` is set, spawns `npm run regenerate -- --no-sync` in `REPO_ROOT` with inherited stdio, and returns its non-zero status (or 1) on failure.
  5. Prints `OPEN_DECISIONS` and returns 0.
- Top-level invocation: runs `main(process.argv.slice(2))` and sets `process.exitCode` to the result. An unexpected throw is logged and sets exit code 1.

## Relationships
- `./options`: supplies `parseArguments`, `isRefusal` and `USAGE` for CLI parsing and validation.
- `./apply`: `applyScaffold` does the actual file writing and registration, and returns a plan that this script uses to report the number of files written and the registered name.
- `./format-text`: `formatWithRepoConfig` is passed to `applyScaffold` as the formatter for generated text.
- `../modules-on-disk`: supplies `REPO_ROOT`, used as the scaffold target and the working directory for the `regenerate` subprocess.

## Notes
- The scaffolder prints open decisions rather than guessing them. The file's header comment points to the module-scaffolder docs section "what-it-does-not-decide" for the rationale.
- If `regenerate` fails, the process exits with its status and the open-decisions list is not printed, even though the files have already been written.
- Errors from `applyScaffold` are reported as a "refused" message. A non-`Error` throw yields an empty message.
