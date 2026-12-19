---
source: scripts/contracts/authorization-roles-bundle.ts
source_sha256: eb853e03fb677c2fef67f303e72d14e7c594ee4569b56a331e1fb7d81bc54471
context_sha256: eb95a94d65078dd09739c852b9000f4088cb2e971e810d58799f11c4c4b49fff
<<<<<<< HEAD
generated_at: 2026-12-14T10:15:06.616321+00:00
=======
generated_at: 2026-12-19T06:02:46.527604+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/authorization-roles-bundle.ts

## Purpose
<<<<<<< HEAD
A `tsx` script that generates `shared/rules/authorization-roles.generated.yaml` by combining a root roles file with one fragment per module (each module's own `authorization-roles.yaml`). It is run via `npm run regenerate`. Under `--check`, it verifies the committed file is not stale instead of rewriting it. The generated file is the one every backend reads at boot.

## Key elements
- `OUTPUT_FILE`: constant path to `shared/rules/authorization-roles.generated.yaml` under `REPO_ROOT`.
- Top-level call to `writeOrCheck(...)`: writes the assembled YAML or, under `--check`, compares against it. It is passed the output path, the assembled content, the label `'its fragments'`, and the regenerate command `'npm run regenerate'`.
- Top-level call to `assembleAuthorizationRoles({ rootFile, modulesRoot })`: builds the content from `shared/rules/authorization-roles.root.yaml` plus the module fragments found under `MODULES_ROOT`.

The file has no exports. It runs on execution.

## Relationships
- `./authorization-roles-assembly`: supplies `assembleAuthorizationRoles`, which does the actual merging of root and fragments. The header names it as the proof that fragments never outlive their module's deletion.
- `./generated-file`: supplies `writeOrCheck`, which handles the write-versus-`--check` behavior.
- `../modules-on-disk`: supplies `REPO_ROOT` and `MODULES_ROOT`, used to locate the root file, the output file and the modules directory.

## Notes
- It is deliberately kept out of `bundle-registry.ts`, for the same reason as `./authorization-bundle`: the PHP twin also reads this file.
- Roles, grants and wording belong in each module's `authorization-roles.yaml` fragment or in the root file. Do not hand-edit the generated YAML.
- Related doc: `docs/understand/authorization-model.md#a-module-adds-to-the-roles`.
=======
A `tsx` script that generates `shared/rules/authorization-roles.generated.yaml`, the committed roles file every backend reads at boot. It assembles the file from a root YAML file plus one `authorization-roles.yaml` fragment per module. Each module's roles, grants and wording therefore live with the module and disappear when it is deleted. It is run through `npm run regenerate`.

## Key elements
- `OUTPUT_FILE`: the path `shared/rules/authorization-roles.generated.yaml`, built from `REPO_ROOT`.
- The top-level `writeOrCheck(...)` call is the whole script. It passes the output path and the assembled content, plus the labels `'its fragments'` and `'npm run regenerate'`. Normally it writes the file. Under `--check` it compares the committed file with the assembled content and reports whether it is stale.
- `assembleAuthorizationRoles({ rootFile, modulesRoot })` is called with `shared/rules/authorization-roles.root.yaml` as the root file and `MODULES_ROOT` as the modules directory.

## Relationships
- `./authorization-roles-assembly`: supplies `assembleAuthorizationRoles`, which builds the YAML content from the root file and the module fragments. The header comment names this file as the proof that fragments don't outlive their module.
- `./generated-file`: supplies `writeOrCheck`, which handles writing versus `--check` comparison.
- `../modules-on-disk`: supplies `REPO_ROOT` and `MODULES_ROOT`, used to locate the root file, the output file and the module fragments.

## Notes
- This script is kept out of `bundle-registry.ts` for the same reason as `./authorization-bundle`: the PHP twin reads this file too.
- The module has no exports, and the generation runs when it is executed or imported.
- The header comment points to `scripts/contracts/fragments.ts#the-seven-bundles` and `docs/understand/authorization-model.md#a-module-adds-to-the-roles` for further background.
>>>>>>> core
