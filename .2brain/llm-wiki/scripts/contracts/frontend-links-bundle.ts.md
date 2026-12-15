---
source: scripts/contracts/frontend-links-bundle.ts
source_sha256: 1e5f53c9d1de142e84fc6924389991997a080e832e2882a3e09173d9d70bae6b
context_sha256: 4684bede1993befbf2fa60234860b43adace00c508a575bc444fba90bfcc8ece
generated_at: 2026-12-14T10:16:39.976291+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/frontend-links-bundle.ts

## Purpose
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
