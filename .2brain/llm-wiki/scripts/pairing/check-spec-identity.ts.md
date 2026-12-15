---
source: scripts/pairing/check-spec-identity.ts
source_sha256: eccf56731d89891a6b41867cc069d3fb5a98c537affdc088a5f89a538bfe9875
context_sha256: b4313083eeb3c9e90d5136c23d13ae978fc71aa61d6bc3d8f40137d3d4e3108f
generated_at: 2026-12-14T10:28:49.684654+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/pairing/check-spec-identity.ts

## Purpose
CLI entry point for the cross-repo contract check (`npm run check`). It compares the files this repo shares with its paired frontend checkout and fails if they have drifted apart. It is wired into `ci.yml`, which checks the sibling out first and passes `FRONTEND_PATH`. It also runs in `npm run complete`. The frontend runs the mirror image of this check against `BACKEND_PATH`.

## Key elements
This is a top-level script with no exports. It runs in this order:

- **`siblingRoot`**: the frontend checkout path, from `resolveFrontendPath()`. That is the shell's `FRONTEND_PATH`, then `.env`'s, then the default.
- **Missing-sibling guard**: if `siblingRoot` does not exist, the script prints setup instructions. Under `CI` it exits 2. Otherwise it warns "SKIPPED" and exits 0.
- **`comparisons` / `problems`**: `compareSharedFiles(siblingRoot)` gives one verdict per file in `SHARED_FILES`. `formatSharedFileProblems` turns the non-identical ones into a report. Any problem exits 1.
- **`twinProblems`**: runs the same kind of check for the audit twin files (`RULES.md`, `check-clean.ts`). Any problem exits 1.
- **Success line**: prints the number of shared files and confirms they are identical to the sibling, labelled with `THIS_REPO`.

## Relationships
- `spec-identity.ts`: provides `compareSharedFiles`, `formatSharedFileProblems`, `SHARED_FILES` and `THIS_REPO`, which hold the shared-file comparison logic and list.
- `audit-twin.ts`: provides `compareAuditTwin` and `formatAuditTwinProblems` for the audit twin comparison.
- `paired-frontend-path.ts`: provides `resolveFrontendPath` and `DEFAULT_FRONTEND_PATH` for locating the frontend checkout.

## Notes
- The exit codes are the interface:
  - `0`: identical, or the sibling is absent on a developer machine.
  - `1`: the contracts forked, or a shared file is missing on one side.
  - `2`: the sibling is missing under `CI`.
- Exit `2` is separate from `1` because it signals an environment problem, such as a misconfigured workflow, not a contract fork. Leniency for a missing sibling applies only locally, so CI cannot hide a real fork.
- The audit twin comparison runs only if the shared-file comparison passed. When both have problems, only the shared-file problems are reported.
- Further background is in `docs/modules/orders-creation-and-exports.md#keeping-the-pair-in-step`.
