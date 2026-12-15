---
source: tests/unit/scripts/pairing/audit-twin.test.ts
source_sha256: e44530730b872643916f394d3987786d55baf6fe68fb8b2d334aa2f3125b0262
context_sha256: 3145b95c255651b1ac36c39dad49c20340f9ad6c64d9a73e7acc81115a96adee
generated_at: 2026-12-14T16:48:07.920517+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/pairing/audit-twin.test.ts

## Purpose
Unit tests for `scripts/pairing/audit-twin.ts`, which checks that the audit rules and the tripwire are identical in two sibling repos. The tests run against two temporary repo roots, so no sibling checkout is needed.

## Key elements
- `roots` / `afterEach`: tracks every temp root created in a case and deletes them all after each test.
- `makeRoot(overrides)`: creates a temp directory holding every file in `AUDIT_TWIN_FILES`. Each file defaults to `# <file>\n- a rule\n`. An override replaces the content, and a `null` override leaves the file out. It returns the root path.
- `describe('compareAuditTwin')` cases:
  - identical roots produce `[]`.
  - a differing `scripts/audit/RULES.md` produces `{ file, status: 'drift' }`.
  - a differing `scripts/audit/check-clean.ts` produces `{ file, status: 'drift' }`.
  - `RULES.md` lines carrying `PER_REPO_MARKER` are ignored, so differing marked lines produce no problems.
  - a file absent on one side produces `missing-there` (absent from the first argument, the sibling) or `missing-here` (absent from the second argument, this repo).
- `describe('formatAuditTwinProblems')` cases:
  - no problems produces an empty string.
  - a problem produces a message containing `<file>: <status>`.

## Relationships
- Imports `AUDIT_TWIN_FILES`, `PER_REPO_MARKER`, `compareAuditTwin` and `formatAuditTwinProblems` from `scripts/pairing/audit-twin.ts`, which is the only code under test.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a graph neighbor, but this file shows no direct interaction with it.

## Notes
- The argument order of `compareAuditTwin` is (sibling, this repo), and the `missing-there` / `missing-here` statuses follow from it.
- The marker exemption is only tested for `RULES.md`.
- Only the `RULES.md` and `check-clean.ts` paths are exercised explicitly. Other entries in `AUDIT_TWIN_FILES` are only covered through the default content.
- Temp directories are created with `mkdtempSync` under the OS temp dir with the prefix `audit-twin-`.
