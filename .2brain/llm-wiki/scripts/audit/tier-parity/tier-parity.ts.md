---
source: scripts/audit/tier-parity/tier-parity.ts
generated_at: 2026-12-14T10:13:03.972113+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/tier-parity/tier-parity.ts

## Purpose
Reports how the fork tiers differ outside `src/modules/`. Files outside that folder should be identical on every tier, except for differences that a YAML config (`tier-parity.yaml`, whose location is passed in by the caller) names with a reason. The script is report-only and never edits a branch. It is run by `npm run audit:tier-parity` and cited by the ddd-drift audit. The paired frontend carries a byte-identical copy of this file.

## Key elements
- `configSchema` / `TierParityConfig`: a zod schema and its inferred type for the config file. It has these fields:
  - `tiers`: at least two `{name, ref}` entries, in merge-forward order.
  - `counted`: path prefixes that are counted but never listed.
  - `allowed`: entries of `{between: [from, to], path, reason}`. `path` is a file or a folder ending in `/`, and `reason` must be non-empty.
- `PairReport`: the result for one pair of neighbouring tiers. It holds `from`, `to`, `counted` (a number), `allowed` (path and reason pairs), `unexplained` (the findings), and `staleEntries`.
- `loadConfig(file)`: reads and parses the YAML at `file` and validates it against the schema. It throws a `ZodError` if the file does not match.
- `differingFiles(repo, from, to)`: runs `git diff --name-only -z --no-renames from to -- . :!src/modules`. It returns sorted repo-relative paths. A rename shows up as a delete plus an add. It runs with `gitEnvironment()` and a 256 MB `maxBuffer`.
- `covers(entry, file)`: internal helper. An entry ending in `/` covers files under that prefix. Otherwise the entry must equal the file path exactly.
- `tierParity(repo, config)`: diffs each tier against the one before it. For each pair it:
  - separates files under `counted` prefixes from the rest;
  - matches the remaining files against that pair's `allowed` entries;
  - reports files nothing explains as `unexplained`;
  - reports allow-list entries that match no differing file as `staleEntries`.
- `formatReport(reports)`: renders one Markdown section per pair. Each section lists the unexplained files, the allowed count, the counted count, and any stale entries.

## Relationships
- `scripts/git-base.ts` supplies `gitEnvironment()`, which sets the environment for the `git diff` call.
- `scripts/audit/tier-parity/run-tier-parity.ts` is the runner for the `audit:tier-parity` command. It presumably calls `loadConfig`, `tierParity` and `formatReport`.
- `scripts/audit/staff-control/SKILL.md` and `tests/unit/scripts/audit/tier-parity.test.ts` are linked in the dependency graph. The test presumably covers this module's exports.

## Notes
- A pair's `allowed` entries only apply when their `between` values equal the two tier names. Matching is by `name`, while the diff itself uses `ref`.
- `tierParity` pairs `config.tiers.slice(1)` with `config.tiers[index]`, which is the tier immediately before it.
- `counted` files are excluded from both the allowed and unexplained checks. A stale entry is judged only against the files left after `counted` is applied.
