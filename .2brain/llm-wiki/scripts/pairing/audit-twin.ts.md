---
source: scripts/pairing/audit-twin.ts
source_sha256: c33c63b517933dfbeb0ee6409b6952ab9b9fef4a241e99af0c709cdf562d693d
context_sha256: f1b52c9fc462b01f42c64399696a9857aebd02860fe90efab1948bd5cc8f770f
generated_at: 2026-12-19T10:43:38.174006+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/pairing/audit-twin.ts

## Purpose
Checks that a small set of audit files are identical in this repo and its sibling repo (the frontend), so a change made on one side can't silently fork from the other. It is kept separate from `SHARED_FILES` because that list covers files this repo produces and copies across, while these files are authored on either side. The frontend carries a byte-identical copy of this script.

## Key elements
- `AUDIT_TWIN_FILES`: the compared paths: `scripts/audit/RULES.md`, `scripts/audit/check-clean.ts` and `scripts/ci/check-workflows.mts`.
- `PER_REPO_MARKER`: the string `<!-- per-repo -->`. Any line containing it is dropped from the comparison.
- `AuditTwinProblem`: a result record `{ file, status }`. `status` is `'drift'`, `'missing-here'` or `'missing-there'`.
- `comparableText(text)`: splits on `\n`, removes lines containing the marker, and rejoins.
- `compareAuditTwin(siblingRoot, here = process.cwd())`: for each twin file, reports `missing-here` or `missing-there` if a copy is absent. Otherwise it compares the `comparableText` of both copies and reports `drift` if they differ. It returns only the problems, so an empty array means the pair agrees.
- `formatAuditTwinProblems(problems, siblingRoot)`: returns an empty string when there are no problems. Otherwise it returns a message that lists each file with its status and tells the reader to make the change in both repos.

## Relationships
- `tests/unit/scripts/pairing/audit-twin.test.ts` is the unit test for this module.
- `scripts/pairing/check-spec-identity.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are graph neighbors. Nothing in this file imports or references them.

## Notes
- The per-repo marker is applied to every file, not only Markdown, because `comparableText` has no file-type check. The header comment describes it as a RULES.md convention. The marked lines cover the report root and the mutation commands.
- Every file is compared in full after the marked lines are removed, so any other difference counts as drift.
- The module only reads files and returns results. The caller decides how to handle the problems, for example by printing the message and failing.
