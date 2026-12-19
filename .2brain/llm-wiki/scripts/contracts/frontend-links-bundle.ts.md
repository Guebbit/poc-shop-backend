---
source: scripts/contracts/frontend-links-bundle.ts
source_sha256: c40cd8881614877adeb78e8344938226507eb4d149912d156785309e47da26a1
context_sha256: 4684bede1993befbf2fa60234860b43adace00c508a575bc444fba90bfcc8ece
generated_at: 2026-12-19T10:39:16.261492+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/frontend-links-bundle.ts

## Purpose
A `tsx` script that builds `shared/rules/frontend-links.generated.yaml` from a root file plus one `frontend-links.yaml` fragment per module. It is run via `npm run regenerate`. Under `--check` it only asserts that the committed file isn't stale. A module that owns the page a link or staff row points at (otherwise the module that reads it) declares that row in its own fragment, so the row can't outlive the module. The generated file is read by every backend at boot, by the frontend's router test, and by the PHP twin.

## Key elements
- `OUTPUT_FILE`: the path `shared/rules/frontend-links.generated.yaml`, under `REPO_ROOT`.
- Top-level `writeOrCheck(...)` call: runs on import. It passes `OUTPUT_FILE`, the assembled content, the label `'its fragments'` and the regenerate command `'npm run regenerate'`. Those last two are presumably used in the staleness message.
- Inputs to assembly: root file `shared/rules/frontend-links.root.yaml` and `MODULES_ROOT`.

## Relationships
- `./frontend-links-assembly`: provides `assembleFrontendLinks({ rootFile, modulesRoot })`, which merges the root file and the module fragments. The header calls it "the proof".
- `./generated-file`: provides `writeOrCheck`, which writes the file or, under `--check`, compares against it.
- `../modules-on-disk`: provides `REPO_ROOT` and `MODULES_ROOT`.

## Notes
- The header points to `scripts/contracts/fragments.ts` for the description of the "seven bundles".
- The header names `./authorization-roles-bundle` as a sibling that is kept out of the bundle registry for the same reason: the frontend and the PHP twin also read this file's output. It is not imported here.
- The script has no exports and does all its work as a side effect when run.
