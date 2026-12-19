---
source: scripts/regenerate-artifacts.ts
<<<<<<< HEAD
source_sha256: f369fdaf3dedde5312ed2eaf7bf39072e0c0f12b8e8a6070769696fa2b5f1020
context_sha256: 3685d86342a53acb900f0a1a65045991b3d26dc7d8dd4a47c034558387ca5870
generated_at: 2026-12-14T10:29:29.411063+00:00
=======
source_sha256: 417820a3327d1de227bd1d2bb71f976d51e4b6bde8835f3e6bba2d61d77bccd3
context_sha256: 3685d86342a53acb900f0a1a65045991b3d26dc7d8dd4a47c034558387ca5870
generated_at: 2026-12-19T06:07:00.564791+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/regenerate-artifacts.ts

## Purpose
<<<<<<< HEAD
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
=======
The single entry point for `npm run regenerate`. It rebuilds every generated artifact (bundles, `*.generated.ts`, `api.generated/`, and the docs tables and config files that generators rewrite) by running an ordered list of commands. It is a script rather than a `&&` chain because the order is not obvious. Most of the ordering exists because the app's own models import `@api/schemas.zod`, so `api.generated/` must exist before anything that imports a module's code runs.

## Key elements
- **`STEPS`**: the ordered chain of `Step` entries. Each entry has:
  - `name`: the label shown in the progress report.
  - `command`: the executable and its arguments.
  - `checks`: whether the command accepts `--check`.
  - `install`: whether `npm install` runs it.
  - `because`: a one-line note on what the step produces and why it sits at that position.
- **Step groups, in order**:
  - Registries and bundles: module registry, scenario registries, authorization bundle, authorization roles, frontend links, cookies, personas.
  - Code generation: `gen:permission-vocabulary`, shared rules, `contracts:bundle`, `gen:api`, `gen:asyncapi`.
  - Docs and ops outputs, none of which run under `--install`: module graph, role matrix, dependency map, rate-limit budgets, scheduled jobs, alert rules, audit actions.
- **Flags and env**:
  - `--no-sync` (`skipSync`): regenerate without touching the paired frontend repo.
  - `--check` (`checkOnly`): run only the steps with `checks: true`, passing `--check` so nothing is written. This is the first half of `npm run check:contracts`.
  - `--install` (`installOnly`): run only the steps with `install: true`, and do no frontend hand-over. This is what `postinstall` runs.
  - `SKIP_REGENERATE_CHECK=1` (`skipCheck`): with `--check`, exits immediately. `.husky/pre-commit` sets it because the hook has just regenerated.
- **`run`**: runs a command with `execFileSync`, with `cwd` set to `REPO_ROOT` and inherited stdio. A failing step therefore throws and stops the run.
- **`steps`**: the filtered list for the current mode.
- **`handOver`**: the last step, `sync:frontend`. It runs `npm run sync:frontend` only if the paired frontend checkout exists and `--no-sync` is not set. Otherwise it prints a skip message.

## Relationships
- `./cli`: provides `hasFlag`, used to read `--no-sync` and `--install`.
- `./modules-on-disk`: provides `REPO_ROOT`, the working directory for every spawned command.
- `./pairing/paired-frontend-path`: provides `resolveFrontendPath()` and `DEFAULT_FRONTEND_PATH`. They decide whether the frontend hand-over runs and what path appears in the skip message.
- `./prune-stray-generated`: provides `pruneStrayGenerated(REPO_ROOT)`. Unless `--check` is set, it runs first and deletes leftover gitignored generated files, such as those left by a branch switch, logging each as `removed stray`.
- The `STEPS` entries invoke generator scripts under `scripts/docs/` and `scripts/contracts/`, plus the npm scripts `gen:*` and `sync:frontend`.

## Notes
- `--check` is read directly from `process.argv` rather than through `hasFlag`.
- Progress lines read `[regenerate] i/N name`. N is `steps.length + 1`, which counts the `sync:frontend` slot, except under `--install`, where there is no hand-over.
- The `--check` and `--install` filters are applied to the same list, and `--check` takes precedence if both are passed. Steps with `checks: false` (`gen:*` npm scripts) are not verified under `--check`.
- A missing paired frontend is deliberately a skip, not a failure, so a solo clone can still regenerate. `npm run sync:frontend` run directly still fails loudly.
- The script never stages files. `.husky/pre-commit` runs it with `--no-sync` and then runs `npm run check:generated` to reject stale committed generated files.
- Client collections (which read `scenarios/subjects.ts`) are not committed and are not a step.
>>>>>>> core
