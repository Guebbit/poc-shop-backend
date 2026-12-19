---
source: scripts/audit/tier-parity/tier-parity.ts
source_sha256: 7d870e08f32940c6a68456215e6cf2e7cf051ed37d29b23274b483f18b7ef081
context_sha256: 5db4b83009056b5a06ba29cfecf831fc3efaa567f781c0bcf5582259acea66d5
generated_at: 2026-12-19T10:37:26.772324+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/tier-parity/tier-parity.ts

## Purpose
Reports how the files outside `src/modules/` differ between neighbouring fork tiers. Those files should be identical on every tier, except for differences that `tier-parity.yaml` names with a reason. The script only reports and never edits a branch. It is run by `npm run audit:tier-parity` and cited by the ddd-drift audit. The paired frontend carries a byte-identical copy.

## Key elements
- `configSchema` / `TierParityConfig`: the zod schema for `tier-parity.yaml` and its inferred type.
  - `tiers`: at least two entries, each `{ name, ref }`, in merge-forward order.
  - `counted`: path prefixes that are counted but never listed.
  - `allowed`: entries of `{ between: [from, to], path, reason }`. `path` is a file or a folder ending in `/`, and `reason` must be non-empty.
- `PairReport`: the result for one tier pair, with these fields:
  - `from` and `to`: the two tier names.
  - `counted`: the number of differing files under a `counted` prefix.
  - `allowed`: differing files an allow-list entry explains, each with its reason.
  - `unexplained`: differing files nothing explains. These are the findings.
  - `staleEntries`: allow-list entries for this pair that match no differing file.
- `loadConfig(file)`: reads the YAML and validates it. It throws a `ZodError` if the file doesn't match the schema.
- `differingFiles(repo, from, to)`: runs `git diff --name-only -z --no-renames from to -- . ':!src/modules'`. It returns sorted repo-relative paths. A rename shows up as a delete plus an add. It throws if git can't resolve a ref.
- `covers(entry, file)`: internal helper. An entry ending in `/` matches by prefix, and any other entry must equal the file exactly.
- `tierParity(repo, config)`: builds one `PairReport` per neighbouring tier pair, in tier order.
- `formatReport(reports)`: renders the reports as Markdown, with one `## from → to` section per pair. Each section gives the unexplained files, the allowed count, the counted count and any stale entries.

## Relationships
- `tier-parity.yaml`: the config that `loadConfig` parses.
- `run-tier-parity.ts`: sits in the same folder and is the runner for this module. Its code isn't shown here, so its exact wiring is unknown.
- `scripts/git-base.ts`: provides `gitEnvironment()`, which is passed as the `env` for the `git` child process.
- The two `SKILL.md` files (silent-failures, staff-control) and the unit test `tests/unit/scripts/audit/tier-parity.test.ts` are related in the dependency graph. This file's content doesn't show how they interact with it.

## Notes
- Only neighbouring tiers are compared: tier n against tier n-1.
- Allow-list entries apply only to the pair whose `between` equals `[previous.name, tier.name]`.
- Files under `counted` prefixes are removed before allow-list matching. They are only tallied and never listed.
- Because `src/modules` is excluded in the git pathspec, module differences never reach the report.
- `maxBuffer` is 256 MB for the git output.
- The doc header says the paired frontend carries a byte-identical copy of this file, so edits should be mirrored there.
