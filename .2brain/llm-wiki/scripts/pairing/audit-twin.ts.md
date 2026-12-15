---
source: scripts/pairing/audit-twin.ts
source_sha256: ff0c7f1025c77e0cc0d54fcf0bac588e3e9a53ef89f67ddb143978c551a06456
context_sha256: f1b52c9fc462b01f42c64399696a9857aebd02860fe90efab1948bd5cc8f770f
generated_at: 2026-12-14T10:28:37.051790+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/pairing/audit-twin.ts

## Purpose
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
