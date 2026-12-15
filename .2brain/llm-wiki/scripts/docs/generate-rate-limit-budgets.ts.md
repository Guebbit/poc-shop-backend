---
source: scripts/docs/generate-rate-limit-budgets.ts
source_sha256: 307fddbd304122288239035f665f402b5a41483c6363d4db6e2bff16c6962a26
context_sha256: f3cdeb8beb9e51ecac14587327814536bc8528a264e3a5f250b03453f1438601
generated_at: 2026-12-14T10:23:17.354910+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/generate-rate-limit-budgets.ts

## Purpose
A `tsx` script that generates the rate-limit budget table in `docs/understand/security.md`. It reads `RateLimitBudget` data from every enabled module's manifest plus `INFRASTRUCTURE_RATE_LIMITS`, so the doc can't silently drift from the code. Only the block between the markers is replaced. The surrounding prose is left alone. With `--check` it reports drift instead of rewriting, which is how `complete` runs it.

## Key elements
- `checkOnly`: set from the `--check` flag (via `hasFlag`).
- `PAGE`: path to `docs/understand/security.md` under the repo root.
- `START` / `END`: the `<!-- rate-limit-budgets:start -->` and `<!-- rate-limit-budgets:end -->` markers bounding the generated block.
- `rows`: every budget tagged with an `owner`. Module budgets come from `resolveRateLimits([appModule])` for each entry in `enabledModules`, owned by the module name. Infrastructure budgets are owned by `'infrastructure'`.
- `windowCell`: renders `'shared'` as `` `NODE_RATE_LIMIT_WINDOW_MS` ``. Numbers render as `<n>ms`.
- `auditedCell`: renders `'first'` as "first per window", a truthy value as "yes", and a falsy value as "no".
- `budgetTable`: builds the Markdown table. Columns are Budget, Namespace, Owner, Env var, Default, Window, Keyed by, Audited.
- Final `applyMarkerBlocks(...)` call: writes or checks the block. It sets `process.exitCode` from the result and routes errors to `failScript`.

## Relationships
- `src/modules.ts`: supplies `enabledModules`.
- `src/kernel/registry.ts`: supplies `resolveRateLimits`, which extracts budgets from a module.
- `src/infrastructure/http/middlewares/rate-limit.ts`: supplies `INFRASTRUCTURE_RATE_LIMITS`.
- `src/types/index.ts` and `src/types/rate-limit-budget.ts`: provide the `RateLimitBudget` type, imported from `@types`.
- `scripts/docs/marker-block.ts`: provides `applyMarkerBlocks`, which does the marker replacement and drift check.
- `scripts/modules-on-disk.ts`: provides `REPO_ROOT`, imported here as `ROOT`.
- `scripts/cli.ts`: provides `hasFlag`.
- `scripts/fail-script.ts`: provides `failScript`, the error handler for the promise chain.

## Notes
- It has the same shape as `generate-role-matrix.ts`: markers in the page, `--check` mode, run from `complete`.
- It does not validate the budgets. It trusts `tests/cross-cutting/rate-limit-budgets.test.ts` to have checked internal consistency already in `complete`.
- The markers must already exist in `security.md`, because the script only rewrites between them.
- `rows` is computed at module load time, so the whole table is built at import.
