---
source: scripts/docs/audit-citations.ts
source_sha256: 0da594cc0bc38048e97604e5ed3ad3aa4f7ebbb0b3efd6cc4fcd95445dff8d7c
context_sha256: 85c296da3df5f914647fa6fc0c7ceb49d9c838da4de95500f4e69fb018858634
generated_at: 2026-12-14T10:21:24.594546+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/audit-citations.ts

## Purpose
Audits the repo paths cited by the audit skills (`.md`) and registries (`.yaml`) under `scripts/audit/**`, checking that each cited file or directory exists on the current tier. It is the audit half of `check-references.ts`, and it exists so these documents cannot silently drift into pointing at files that no longer exist.

## Key elements
- `deadAuditCitations(files, context)`: main entry point. Scans every `AuditFile` (skipping the tier-parity registry) and returns `{ citations, dead }`, in file order.
- `belowAuditFloor(files, citations)`: returns true when fewer than 18 audit files or fewer than 500 citations were read. A sweep that reads nothing would otherwise report a clean tree.
- `AUDIT_FLOORS`: the floors as an `"18/500"` string, for the refusal message.
- `AuditFile`, `AuditCitations`, `AuditContext`: exported types.
  - `AuditFile` is a path and its text.
  - `AuditCitations` is the claim count plus the dead `file: path` entries.
  - `AuditContext` holds the tsconfig aliases, top-level roots, the sets of path tails for this repo (`own`) and the paired frontend (`peer`, possibly `undefined`), and `peerDirectory`.
- Internal helpers:
  - `spansOf` pulls inline-code spans from markdown, or whitespace/punctuation-split tokens from YAML.
  - `expandBraces` expands `{a,b}` sets recursively.
  - `claimedPath` filters out non-paths and resolves aliases.
  - `unresolved` decides which tree to check and whether the claim is dead.
  - `saysTierHas` detects the "on a tier that has the `<m>` module" wording.
  - `deadInFile` walks the lines of one file.

## Relationships
- Imports `allowed`, `claimsAPath`, `NOT_A_PATH`, `resolves` and `throughAliases` from `repo-references.ts`. That file supplies the path-claim and resolution primitives.
- Is the audit counterpart of `check-references.ts`, which drives the sweep and builds the `AuditContext`.
- Is covered by `tests/unit/scripts/docs/audit-citations.test.ts`.
- `tests/contract/ownership-shop.contract.test.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are graph neighbors. Nothing in this file shows how they interact with it.

## Notes
- Skips: fenced code blocks in markdown, the tier-parity registry (the `TIER_PARITY_REGISTRY` constant, the allow-list of `tier-parity.ts`, which names other tiers' files on purpose), and `src/modules/<m>/…` paths when the tier lacks module `<m>` and the line says "on a tier that has the `<m>` module".
- Does not check `docs/…#anchor` citations (`code-citations.ts` handles those), bare file names, or globs.
- In YAML, paths under a `frontend:` key, or spelled `<peerDirectory>/…`, are resolved in the paired frontend. They are skipped when no frontend is checked out.
- `:line` and `#anchor` suffixes and trailing punctuation or slashes are stripped before resolving.
- `citations` counts every claim, resolved or not.
