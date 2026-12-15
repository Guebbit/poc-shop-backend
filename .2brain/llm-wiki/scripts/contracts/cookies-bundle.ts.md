---
source: scripts/contracts/cookies-bundle.ts
source_sha256: 7c4baa4261a33bd308810ab650dc6797c8318d793d48380408efbb542364fc5f
context_sha256: 16cfacb235167f2829700d8ea806a81cac8eb58887f436c2823746598c329c4b
generated_at: 2026-12-14T10:15:51.905930+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/cookies-bundle.ts

## Purpose
A `tsx` script that generates `shared/rules/cookies.generated.yaml` from a root file (`shared/rules/cookies.root.yaml`) plus one `cookies.yaml` fragment per module. Each module declares the cookies it sets in its own fragment, so a cookie row cannot outlive its module. It runs as part of `npm run regenerate`, and in `--check` mode it verifies the committed file is not stale.

## Key elements
- `OUTPUT_FILE` — path to `shared/rules/cookies.generated.yaml`. This is the committed file that every backend reads at boot and that the frontend's privacy table walks.
- Top-level `writeOrCheck(...)` call — the script's only action. It passes `OUTPUT_FILE`, the output of `assembleCookies({ rootFile, modulesRoot })`, the label `'its fragments'` and the regenerate command `'npm run regenerate'`.

## Relationships
- `./cookies-assembly` — provides `assembleCookies`, which merges the root YAML and the module fragments into the file's contents. The header calls it "the proof" that fragments are tied to their modules.
- `./generated-file` — provides `writeOrCheck`, which either writes the output or, under `--check`, compares it with the committed file. The label and the `npm run regenerate` command are passed to it.
- `../modules-on-disk` — provides `REPO_ROOT` and `MODULES_ROOT`. These locate the output and root files and the directory scanned for fragments.

## Notes
- It is deliberately kept out of `bundle-registry.ts`, for the same reason as `./frontend-links-bundle`: the frontend and the PHP twin also read this file.
- The header's `@see` points to a "the seven bundles" section of a contract-fragmentation doc. That doc is not in this repository, so see `scripts/contracts/fragments.ts` for related background.
- The file has no exports. Importing it runs the generation or check immediately.
