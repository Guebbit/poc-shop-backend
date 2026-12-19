---
source: scripts/pairing/audit-twin.ts
source_sha256: c33c63b517933dfbeb0ee6409b6952ab9b9fef4a241e99af0c709cdf562d693d
context_sha256: f1b52c9fc462b01f42c64399696a9857aebd02860fe90efab1948bd5cc8f770f
<<<<<<< HEAD
generated_at: 2026-12-14T10:28:37.051790+00:00
=======
generated_at: 2026-12-19T06:06:14.175923+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/pairing/audit-twin.ts

## Purpose
<<<<<<< HEAD
Checks that `scripts/audit/RULES.md` and `scripts/audit/check-clean.ts` are the same in this repo and its sibling checkout, so an audit rule changed on one side can't silently diverge. It is kept separate from the `SHARED_FILES` list because that list covers files this repo produces and copies across, whereas these two files are authored on either side. The frontend repo carries a byte-identical copy of this file.

## Key elements
- `AUDIT_TWIN_FILES` — the two paths compared: `scripts/audit/RULES.md` and `scripts/audit/check-clean.ts`.
- `PER_REPO_MARKER` — the string `<!-- per-repo -->`. Any line containing it is excluded from comparison.
- `AuditTwinProblem` — result entry `{ file, status }`, where `status` is `'drift'`, `'missing-here'` or `'missing-there'`.
- `comparableText(text)` — splits on `\n`, drops lines containing the marker, and rejoins. It is applied to both files, not only Markdown.
- `compareAuditTwin(siblingRoot, here = process.cwd())` — for each twin file, reports `missing-here` or `missing-there` if a copy doesn't exist. Otherwise it compares the `comparableText` of both copies and reports `drift` if they differ. It returns an empty array when the pair agrees.
- `formatAuditTwinProblems(problems, siblingRoot)` — builds the failure message, or an empty string when there are no problems. The message lists each `file: status` and says to make the change in both repos or mark a legitimately differing line with the marker.

## Relationships
- `tests/unit/scripts/pairing/audit-twin.test.ts` is the unit test for this module.
- `scripts/pairing/check-spec-identity.ts` sits alongside it in `scripts/pairing/`. The listing gives no direct code dependency between the two.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a graph neighbor. This file shows no direct interaction with it.

## Notes
- The marker is meant for the lines that may legitimately differ between repos, such as the report root and the mutation commands in RULES.md.
- Marker filtering applies to every compared file, including `check-clean.ts`. Because of this, a marked line in that file would also be ignored.
- The file reads from disk with `existsSync` and `readFileSync`. The "here" root defaults to `process.cwd()`.
- Because the file must stay byte-identical across both repos, edit it in both.
=======
Checks that the audit files shared by this repo and its sibling repo (the frontend) stay identical, so a change made on one side can't silently fork. It's a separate file rather than a `SHARED_FILES` entry because that list covers files this repo produces and copies across, while these files are authored on either side. The frontend carries a byte-identical copy of this module.

## Key elements
- `AUDIT_TWIN_FILES`: the three compared paths: `scripts/audit/RULES.md`, `scripts/audit/check-clean.ts` and `scripts/ci/check-workflows.mts`.
- `PER_REPO_MARKER`: the string `<!-- per-repo -->`. A line containing it is dropped from the comparison.
- `AuditTwinProblem`: `{ file, status }`, where `status` is `'drift'`, `'missing-here'` or `'missing-there'`.
- `comparableText(text)`: splits on newlines, removes lines containing the marker, and rejoins them.
- `compareAuditTwin(siblingRoot, here = process.cwd())`: reads each twin file from both roots. It reports `missing-here` or `missing-there` if a copy is absent, and `drift` if the `comparableText` values differ. It returns one entry per mismatched file, or an empty array if the pair agrees.
- `formatAuditTwinProblems(problems, siblingRoot)`: returns an empty string when there are no problems. Otherwise it returns a message that lists each `file: status` and tells the reader to make the change in both repos.

## Relationships
- `tests/unit/scripts/pairing/audit-twin.test.ts` is the unit test for this module.
- `scripts/pairing/check-spec-identity.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are graph neighbors. Nothing in this file imports or references them, so any link between them isn't visible here.

## Notes
- The marker filter is applied to every file, not just `RULES.md`. The doc comment says it is meant for the Markdown file, where the report root and mutation commands are the intended differences.
- Missing-file checks run in order: this repo's copy first, then the sibling's. If both are absent, only `missing-here` is reported.
- The module only compares and formats. It doesn't print or exit, so the caller decides how to surface the message.
>>>>>>> core
