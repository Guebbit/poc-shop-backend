---
source: scripts/regenerate-artifacts.ts
source_sha256: 4970290eb4ed54a28bf910ae34731df411c268df15760df9779cf210611fedbb
context_sha256: 3685d86342a53acb900f0a1a65045991b3d26dc7d8dd4a47c034558387ca5870
generated_at: 2026-12-19T10:44:22.290401+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/regenerate-artifacts.ts

## Purpose
The single entry point for `npm run regenerate`. It rebuilds every generated artifact (registries, contract bundles, generated API/types, docs tables, alert rules, crontab) in a fixed order, then hands the backend-owned files to the paired frontend repo. It is a script and not a `&&` chain because the order is not obvious: the app's models import `@api/schemas.zod`, so `api.generated/` must exist before anything that imports module code runs. Most output is gitignored. The committed exceptions are the shared-rules schemas, the authorization keys, the two Prometheus alert files, the crontab and the rewritten docs tables.

## Key elements
- **`STEPS`**: the ordered chain of `Step` entries. Each has `name`, `command`, `checks` (accepts `--check`), `install` (needed by `npm install`) and `because` (a one-line reason, printed as the run proceeds). Steps in order:
  - module registry
  - scenario registries
  - authorization bundle
  - authorization roles
  - frontend links
  - cookies
  - personas
  - `gen:permission-vocabulary`
  - shared rules
  - `contracts:bundle`
  - `gen:api`
  - `gen:asyncapi`
  - module graph
  - role matrix
  - dependency map
  - rate-limit budgets
  - scheduled jobs
  - alert rules
  - audit actions
- **`Step`**: the interface describing one entry.
- **Mode flags**:
  - `skipSync` (`--no-sync`) skips the frontend hand-over.
  - `checkOnly` (`--check`) runs only steps with `checks: true`, appending `--check` to each, and writes nothing.
  - `installOnly` (`--install`) runs only steps with `install: true` and skips the hand-over.
  - `skipCheck` is `--check` combined with `SKIP_REGENERATE_CHECK=1`. The script then logs a message and exits 0.
- **`run`**: runs a command with `execFileSync`, with `cwd` set to `REPO_ROOT` and inherited stdio, so the child's output is the progress report. A failing step throws and stops the run.
- **`steps`**: the filtered step list for the current mode.
- **`handOver`**: the last step, `sync:frontend`. It skips with a message under `--no-sync`, or when no paired checkout exists at `resolveFrontendPath()`. Otherwise it runs `npm run sync:frontend`.

## Relationships
- `scripts/cli.ts`: supplies `hasFlag`, used for `--no-sync` and `--install`.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, the working directory for every child command.
- `scripts/pairing/paired-frontend-path.ts`: supplies `resolveFrontendPath()` and `DEFAULT_FRONTEND_PATH`, used to find the paired frontend and to report where it was expected.
- `scripts/prune-stray-generated.ts`: `pruneStrayGenerated(REPO_ROOT)` runs first when not in `--check` mode. It removes gitignored generated files left behind by a branch switch and logs each one.
- The steps themselves are separate scripts under `scripts/docs/` and `scripts/contracts/`, plus npm scripts (`gen:*`). They are launched as child processes, not imported.

## Notes
- Step order matters. A `because` string says what a step must follow. For example, `gen:permission-vocabulary` and shared rules must run before the first bundle on a clean checkout, because the bundler loads the kernel.
- `--check` is read directly from `process.argv` rather than through `hasFlag`.
- The header says `.husky/pre-commit` runs this with `--no-sync`, then checks that committed generated files are not stale. The script never stages files.
- The `--check` mode is the first half of `npm run check:contracts`.
- `postinstall` uses `--install`, so `npm install` and `regenerate` share one step list.
- `gen:*` npm steps have `checks: false`, so they are skipped under `--check`.
- A missing paired frontend is skipped, not fatal, so a solo clone can still regenerate. `npm run sync:frontend` run directly still fails loudly.
- Client collections are not a step. They read `scenarios/subjects.ts` and are not committed.
