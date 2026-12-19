---
source: scripts/audit/tier-parity/tier-parity.ts
source_sha256: 7d870e08f32940c6a68456215e6cf2e7cf051ed37d29b23274b483f18b7ef081
<<<<<<< HEAD
context_sha256: adf8e0658b7beed7049fe41f1207da8736648495cd021a5a4f8459b8f447640a
generated_at: 2026-12-15T05:55:27.136033+00:00
=======
context_sha256: b818d67b7a64b4eeae12efb87667e0d89d3a6c30fcd74480ae376feec805c163
generated_at: 2026-12-19T06:02:05.175662+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/tier-parity/tier-parity.ts

## Purpose
<<<<<<< HEAD
Audits "tier parity": every file outside `src/modules/` should be identical across the fork tiers, except for differences that `tier-parity.yaml` names with a reason. It is report-only and never edits a branch. It is run by `npm run audit:tier-parity` and cited by the ddd-drift audit. The paired frontend carries a byte-identical copy of this file.

## Key elements
- `configSchema` / `TierParityConfig`: a zod schema and its inferred type for `tier-parity.yaml`.
  - `tiers` is an ordered list of `{name, ref}` with at least 2 entries, in merge-forward order.
  - `counted` is a list of path prefixes that are counted but not listed.
  - `allowed` is a list of `{between: [from, to], path, reason}` entries. `reason` must be non-empty.
- `PairReport`: the result for one pair of neighbouring tiers. Its fields are `from`, `to`, `counted`, `allowed` (path plus reason), `unexplained` (the findings) and `staleEntries`.
- `loadConfig(file)`: reads and parses the YAML and validates it with zod. It throws a `ZodError` if the file does not match the schema.
- `differingFiles(repo, from, to)`: runs `git diff --name-only -z --no-renames` between two refs, excluding `:!src/modules`. It returns a sorted list of paths. A rename shows up as a delete plus an add. It uses `gitEnvironment()` for the git environment and a 256 MB `maxBuffer`.
- `covers(entry, file)`: an internal helper. An entry ending in `/` matches by folder prefix. Any other entry must match the file exactly.
- `tierParity(repo, config)`: compares each tier with the one before it and returns one `PairReport` per pair.
  - Files under a `counted` prefix are tallied only.
  - The remaining files are matched against the allow-list entries for that exact pair.
  - Files no entry explains go into `unexplained`.
  - Entries that match no differing file go into `staleEntries`.
- `formatReport(reports)`: renders the reports as Markdown, with one `## from → to` section per pair. Each section shows the unexplained files, the allowed count, the counted count and any stale entries.

## Relationships
- `tier-parity.yaml`: the config that `loadConfig` reads, supplying the tiers, counted prefixes and allow-list.
- `run-tier-parity.ts`: the runner that the `audit:tier-parity` script presumably invokes. It would use these exports to load the config, compute the reports and print them.
- `scripts/git-base.ts`: provides `gitEnvironment()`, which is passed as the environment for the `git diff` call.
- `src/infrastructure/adapters/cache.ts`: appears in the dependency graph, but this file does not import it directly.
- `tests/unit/scripts/audit/tier-parity.test.ts`: unit tests for this module.
- `tests/unit/scripts/mutation/ci/waves.test.ts`: also related through the graph. Nothing in this file shows how.

## Notes
- Only neighbouring tiers are compared, in the order given in the YAML. Allow-list `between` names must match the `from` and `to` tier names exactly, in that order.
- `tierParity` pairs `config.tiers.slice(1)` with `config.tiers[index]`, which is the tier before it.
- The `counted` filter is applied before allow-list matching. A counted file therefore never appears as unexplained or allowed.
- Stale-entry detection only looks at files not covered by `counted`.
- `differingFiles` throws if git cannot resolve a ref. All refs must exist locally in the repo directory.
=======
Checks that the files outside `src/modules/` are the same on every fork tier, except for differences that a tier-parity config file names with a reason. It only reports. It never edits a branch. It is run by `npm run audit:tier-parity` and cited by the ddd-drift audit. The file notes that the paired frontend carries a byte-identical copy.

## Key elements
- `configSchema` / `TierParityConfig`: a zod schema and its inferred type for the tier-parity config file (YAML).
  - `tiers`: at least two entries, each with a `name` and a `ref` (the branch), in merge-forward order.
  - `counted`: path prefixes that differ by design. They are counted but not listed.
  - `allowed`: entries with `between` (a pair of tier names), `path` (a file, or a folder ending in `/`) and a non-empty `reason`.
- `PairReport`: the result for one pair of neighbouring tiers. Its fields are `from`, `to`, `counted`, `allowed` (path plus reason), `unexplained` (the findings) and `staleEntries`.
- `loadConfig(file)`: reads and parses the YAML at the given path and validates it with zod. It throws a `ZodError` on a schema mismatch.
- `differingFiles(repo, from, to)`: runs `git diff --name-only -z --no-renames from to -- . ':!src/modules'` with `execFileSync`. It returns sorted repo-relative paths. A rename shows up as a delete plus an add.
- `covers(entry, file)`: an internal helper. A trailing `/` makes the entry a folder prefix. Otherwise it needs an exact path match.
- `tierParity(repo, config)`: compares each tier with the one before it and returns one `PairReport` per pair.
  - It first removes files under `counted` prefixes.
  - It then matches the rest against the `allowed` entries for that exact pair.
  - Files no entry explains become `unexplained`.
  - Allowed entries that match no differing file become `staleEntries`.
- `formatReport(reports)`: renders the reports as Markdown. Each pair gets a `## from → to` section. It lists the unexplained files, the allowed count, the counted count and any stale entries.

## Relationships
- `scripts/git-base.ts`: provides `gitEnvironment()`, which is passed as the `env` of the git subprocess.
- `scripts/audit/tier-parity/run-tier-parity.ts` and `tests/unit/scripts/audit/tier-parity.test.ts`: the module's exports are public. The runner and the test are the likely consumers, but their contents are not visible here.
- `docs/understand/branches-and-forks.md`: the other neighbours are not imported. The repo's tier and fork layout is likely documented there.

## Notes
- The diff excludes `src/modules/`. `counted` prefixes then hide further paths from the listing but still add to `counted`.
- `allowed` entries apply only to the pair whose `between` equals `[previous.name, tier.name]`. Pairs are always adjacent tiers in list order.
- `maxBuffer` is 256 MiB for the git output.
- A stale entry means the allow-list no longer matches any difference, so it can be deleted.
>>>>>>> core
