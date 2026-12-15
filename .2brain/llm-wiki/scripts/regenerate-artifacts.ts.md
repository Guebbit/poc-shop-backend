---
source: scripts/regenerate-artifacts.ts
source_sha256: f369fdaf3dedde5312ed2eaf7bf39072e0c0f12b8e8a6070769696fa2b5f1020
context_sha256: 3685d86342a53acb900f0a1a65045991b3d26dc7d8dd4a47c034558387ca5870
generated_at: 2026-12-14T10:29:29.411063+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/regenerate-artifacts.ts

## Purpose
Single entry point (`npm run regenerate`) that rebuilds every generated artifact by running a fixed, ordered list of generator commands, then hands backend-owned files to the paired frontend repo. It is a script rather than a `&&` chain because the order is not obvious. The main constraint is that the app's models import `@api/schemas.zod`, so `api.generated/` must exist before anything that imports module code runs.

## Key elements
- **Flags / env**
  - `--no-sync` (`skipSync`) regenerates without touching the paired repo.
  - `--check` (`checkOnly`) verifies instead of writing. Only steps with `checks: true` run, each with `--check` appended.
  - `--install` (`installOnly`) runs only steps flagged `install`, with no frontend hand-over. `postinstall` uses it.
  - `SKIP_REGENERATE_CHECK=1` (`skipCheck`) only applies together with `--check`. The script logs a skip message and exits 0. `.husky/pre-commit` sets it because it has just regenerated.
- **`Step` interface**: `name`, `command`, `checks`, `install`, and `because`. `because` is a one-line explanation printed as the run proceeds, which also records ordering constraints.
- **`STEPS`**: the ordered chain. In order, it covers:
  - Install-tier steps: module registry, scenario registries, the authorization, frontend-links, cookies and personas bundles, `gen:permission-vocabulary`, shared rules, `contracts:bundle`, `gen:api` and `gen:asyncapi`.
  - Non-install, docs and ops steps: module graph, role matrix, dependency map, rate-limit budgets, scheduled jobs, alert rules and audit actions.
  - `gen:permission-vocabulary`, `gen:api` and `gen:asyncapi` are npm scripts with `checks: false`. The others are `tsx` scripts with `checks: true`.
- **`run`**: runs a command with `execFileSync`, with `cwd` set to `REPO_ROOT` and inherited stdio, so the child's output is the progress report.
- **`steps`**: the filtered step list for the current mode.
- **`handOver`**: the final `sync:frontend` step. It is skipped under `--no-sync`, and also skipped, not fatal, when no paired frontend checkout exists on disk. Otherwise it runs `npm run sync:frontend`.

## Relationships
- `scripts/cli.ts`: provides `hasFlag`, used to read `--no-sync` and `--install`.
- `scripts/modules-on-disk.ts`: provides `REPO_ROOT`, the working directory for every spawned step.
- `scripts/pairing/paired-frontend-path.ts`: provides `resolveFrontendPath` and `DEFAULT_FRONTEND_PATH`. They locate the sibling frontend checkout and are used in the skip message.
- `scripts/prune-stray-generated.ts`: `pruneStrayGenerated(REPO_ROOT)` runs before the steps in non-check mode. It deletes gitignored generated files left by a branch switch, logging each as `removed stray …`.
- The generator scripts it spawns (`scripts/docs/*`, `scripts/contracts/*`) and the npm scripts are invoked as child processes, not imported.

## Notes
- `--check` is read directly from `process.argv` rather than through `hasFlag`.
- Output is mostly gitignored. The committed exceptions are the shared-rules schemas, the authorization keys, the two Prometheus alert files, the crontab and the docs tables that the doc steps rewrite. The script never stages files.
- `.husky/pre-commit` runs it with `--no-sync`, then `npm run check:generated` rejects a commit whose committed generated files are stale.
- The progress counter is `i/(steps + 1)` outside `--install`. The extra slot is the `sync:frontend` hand-over, which is numbered last.
- Client collections that read `scenarios/subjects.ts` are not committed and are not a step.
- When adding a step, put it after the steps it depends on and state that in `because`.
