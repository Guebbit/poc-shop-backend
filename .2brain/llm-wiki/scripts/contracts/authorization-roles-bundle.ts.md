---
source: scripts/contracts/authorization-roles-bundle.ts
generated_at: 2026-12-19T10:38:40.010102+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/authorization-roles-bundle.ts

## Purpose
A `tsx` script that produces `shared/rules/authorization-roles.generated.yaml`, the committed roles file every backend reads at boot. It is assembled from one root file plus a per-module fragment (`authorization-roles.yaml`). Roles, grants and wording therefore live with their module and disappear when it is deleted. Run it with `npm run regenerate`. Under `--check` it only asserts that the committed file is not stale.

## Key elements
- `OUTPUT_FILE`: the path `shared/rules/authorization-roles.generated.yaml` under `REPO_ROOT`.
- Top-level `writeOrCheck(...)` call: the file's only action. It calls `assembleAuthorizationRoles` with these inputs:
  - `rootFile`: `shared/rules/authorization-roles.root.yaml`.
  - `modulesRoot`: `MODULES_ROOT`.

  It then writes the result to `OUTPUT_FILE`, or compares against it in check mode. The label `'its fragments'` and the fix command `'npm run regenerate'` are passed as the last two arguments.

## Relationships
- `./authorization-roles-assembly`: provides `assembleAuthorizationRoles`, which builds the YAML content from the root file and the module fragments. The header comment calls it "the proof" that fragments don't outlive their module.
- `./generated-file`: provides `writeOrCheck`, which writes the file or, under `--check`, compares the committed file with the assembled content.
- `../modules-on-disk`: provides `REPO_ROOT` and `MODULES_ROOT`, used to locate the output, the root file and the module fragments.

## Notes
- It is deliberately kept out of `bundle-registry.ts`, for the same reason as `./authorization-bundle`. The header says this is because the PHP twin also reads this file.
- The module has no exports. It runs on import or execution.
- The header comment points to `docs/understand/authorization-model.md#a-module-adds-to-the-roles`. It also references the section "the seven bundles" in a contract-fragmentation doc. That doc is not at `docs/build/contract-fragmentation.md` in this repository; `scripts/contracts/fragments.ts` is the likely intended target.
