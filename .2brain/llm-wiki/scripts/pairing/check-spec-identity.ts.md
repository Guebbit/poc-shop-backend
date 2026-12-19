---
source: scripts/pairing/check-spec-identity.ts
source_sha256: 65b4102f2408021d31c27cf41076546a4e16fddcd3ff00560a120f26b7bb02b7
context_sha256: b4313083eeb3c9e90d5136c23d13ae978fc71aa61d6bc3d8f40137d3d4e3108f
generated_at: 2026-12-19T10:43:49.590621+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/pairing/check-spec-identity.ts

## Purpose
CLI entry point for the cross-repo contract check (`npm run check:pairing`). It compares the files this repo shares with its paired frontend checkout and fails if the two have drifted apart. It is wired into `ci.yml` and `npm run complete`, and the frontend runs the mirror image against `BACKEND_PATH`.

## Key elements
This is a top-level script with no exports. It runs in this order:
- **`siblingRoot`**: the frontend checkout path, from `resolveFrontendPath()`. That is the shell's `FRONTEND_PATH`, then `.env`'s, then the default.
- **Missing-sibling guard**: if `siblingRoot` doesn't exist, it prints a message with clone and `FRONTEND_PATH` instructions. It exits `2` when `CI` is set and `0` with a "SKIPPED" warning otherwise.
- **`comparisons` / `problems`**: `compareSharedFiles(siblingRoot)` gives one verdict per shared file. `formatSharedFileProblems` turns those into a report, and any drift prints the report and exits `1`.
- **`twinProblems`**: `compareAuditTwin` and `formatAuditTwinProblems` check the audit twin files (`RULES.md`, `check-clean.ts`). Any drift exits `1`.
- **Success**: logs how many shared files, plus the audit twin files, match the sibling, and exits normally (`0`).

## Relationships
- `spec-identity.ts`: supplies `compareSharedFiles`, `formatSharedFileProblems`, `SHARED_FILES` (the list and count of shared files) and `THIS_REPO` (the repo label in the success message).
- `audit-twin.ts`: supplies `compareAuditTwin` and `formatAuditTwinProblems` for the audit twin comparison.
- `paired-frontend-path.ts`: supplies `resolveFrontendPath` and `DEFAULT_FRONTEND_PATH` for locating the frontend checkout and for the clone hint.

## Notes
- The exit codes are the interface:
  - `0`: identical, or the sibling is absent on a developer machine.
  - `1`: the contracts have forked, or a shared file is missing on one side.
  - `2`: the sibling is missing under `CI`.
- Exit `2` is separate from `1` because it signals an environment problem, not a contract problem. A missing sibling is lenient locally and fatal in CI, where leniency could hide a real fork.
- The audit twin check only runs if the shared-file check passes, because the first failure exits immediately.
