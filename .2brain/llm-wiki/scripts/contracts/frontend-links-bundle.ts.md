---
source: scripts/contracts/frontend-links-bundle.ts
source_sha256: c40cd8881614877adeb78e8344938226507eb4d149912d156785309e47da26a1
context_sha256: 4684bede1993befbf2fa60234860b43adace00c508a575bc444fba90bfcc8ece
<<<<<<< HEAD
generated_at: 2026-12-14T10:16:39.976291+00:00
=======
generated_at: 2026-12-19T06:03:11.708891+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/frontend-links-bundle.ts

## Purpose
<<<<<<< HEAD
A `tsx` script that generates `shared/rules/frontend-links.generated.yaml` from a root file plus one fragment per module. It is run via `npm run regenerate`. With `--check`, it instead asserts that the committed file isn't stale. The generated file is read at boot by every backend, and the frontend's router test walks it.

## Key elements
- `OUTPUT_FILE`: the path `shared/rules/frontend-links.generated.yaml` under `REPO_ROOT`.
- Top-level call to `writeOrCheck(...)`: it takes `OUTPUT_FILE`, the assembled content, the label `'its fragments'` and the regenerate command `'npm run regenerate'`. It writes the file, or compares it under `--check`.
- Call to `assembleFrontendLinks({ rootFile, modulesRoot })`: it uses `shared/rules/frontend-links.root.yaml` as the root file and `MODULES_ROOT` as the modules directory.

The file has no exports. It runs on execution.

## Relationships
- `./frontend-links-assembly`: provides `assembleFrontendLinks`, which builds the content from the root file and the module fragments. The header names this file as the proof that each fragment lives in the module that reads the link or staff page.
- `./generated-file`: provides `writeOrCheck`, which handles writing versus the `--check` comparison.
- `../modules-on-disk`: provides `REPO_ROOT` and `MODULES_ROOT`.

## Notes
- Each module declares the links or staff pages it reads in its own `frontend-links.yaml`. This keeps a row from outliving its module.
- It is deliberately kept out of `bundle-registry.ts`, for the same reason as `./authorization-roles-bundle`: the frontend and the PHP twin read the file too.
- It is one of "the seven bundles" described in `scripts/contracts/fragments.ts`.
- The output is a committed generated file, so edit the root file or the fragments rather than the YAML itself.
=======
A `tsx` script that generates `shared/rules/frontend-links.generated.yaml` by combining a root file with one fragment per module. It runs through `npm run regenerate`. With `--check`, it only verifies that the committed file isn't stale. The generated file is read at boot by every backend, by the frontend's router test, and by the PHP twin.

## Key elements
- `OUTPUT_FILE`: the path `shared/rules/frontend-links.generated.yaml`, resolved from `REPO_ROOT`.
- Top-level `writeOrCheck(...)` call: the file's only action. It runs on import and has no exports. It passes `OUTPUT_FILE`, the YAML text from `assembleFrontendLinks`, the label `'its fragments'`, and the regenerate command `'npm run regenerate'`.
- `assembleFrontendLinks({ rootFile, modulesRoot })`: called with `shared/rules/frontend-links.root.yaml` and `MODULES_ROOT`.

## Relationships
- `./frontend-links-assembly`: provides `assembleFrontendLinks`, which merges the root file with the per-module fragments. The header comment names it as the proof for the fragment rule.
- `./generated-file`: provides `writeOrCheck`, which writes the output or, under `--check`, compares against the committed file. It uses the label and the `npm run regenerate` hint, presumably in its staleness message.
- `../modules-on-disk`: provides `REPO_ROOT` and `MODULES_ROOT`, the base paths for the input and output files.

## Notes
- Fragment ownership: the module that owns the page a link or staff row points at declares it in its own `frontend-links.yaml`. If no module owns the page, the module that reads it does. The row therefore goes away with the module.
- This bundle is deliberately not part of `bundle-registry.ts`, for the same reason as `./authorization-roles-bundle`: the frontend and the PHP twin also read the output.
- The header comment points to `the-seven-bundles` in the contract-fragmentation docs for background. Per the reviewer's suggestion, `scripts/contracts/fragments.ts` may be the related file to check.
>>>>>>> core
