---
source: scripts/testing/order-random.ts
source_sha256: 61c410550c6a038ae8388bc6fb139b5f62392c2b8ad897ee76f7a299999fdd21
context_sha256: 99cf18094b42cc40640014f5f922405461f50a3b27b8b9078d0b7d8ea5b8cb6f
generated_at: 2026-12-14T10:33:39.321977+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/order-random.ts

## Purpose
Entry point for `npm run test:order-random`. It runs the integration, contract and fuzz test layers one after another, each with shuffled test order and the same seed. This catches order-dependent tests. Layers run separately through `run-suite.ts` so each keeps its own memory-bounded shards (running all three in one process hit Node's heap ceiling).

## Key elements
- `LAYERS` — `['integration', 'contract', 'fuzz']`, the layers shuffled, in run order.
- `passthrough` — the caller's own CLI arguments (`process.argv.slice(2)`), forwarded to every layer.
- `seedArgument` — the caller's `--seed=<n>` if given. Otherwise `--seed=` plus `Date.now()` in seconds. It is printed first as `[order-random] --seed=…`, so a run that dies midway still names its seed.
- `red` — the layers whose `spawnSync` call exited non-zero. Each layer runs `npx tsx scripts/testing/run-suite.ts <layer> --keep-going --randomize --showSeed <passthrough minus seed> <seed>` with `cwd: REPO_ROOT` and inherited stdio.
- Final check — if any layer was red, it logs `[order-random] red: <layers> (<seed>)` to stderr and exits with code 1.

## Relationships
- Imports `REPO_ROOT` from `scripts/modules-on-disk.ts` and uses it as the working directory for each spawned layer.

## Notes
- `--randomize` shuffles tests inside a file, never the files themselves, so sharding loses no coverage.
- A failing shard does not stop the next one (`--keep-going`), and a failing layer does not stop the next layer. The run reports every broken test and exits red at the end if any layer failed.
- The seed argument is removed from the passthrough list and appended last, so a user-supplied `--seed` is never duplicated and the same seed reaches every layer.
- To reproduce a run, pass `--seed=<n>`. Any other extra arguments go to every layer.
