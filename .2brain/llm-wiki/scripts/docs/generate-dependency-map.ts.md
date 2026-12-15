---
source: scripts/docs/generate-dependency-map.ts
source_sha256: 7bc5923ec2a379d34eb840ac2d8b386a6ea9779439f9331ccb79eb13611161ec
context_sha256: 6d02a8feb42bc18df986c203af211da75fc7c078eb5695eb261377158d0fb0db
generated_at: 2026-12-14T10:22:43.540860+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/generate-dependency-map.ts

## Purpose
A `tsx` script that generates the two tables in `docs/reference/package-dependencies.md`. One lists every `package.json` dependency grouped by purpose. The other lists packages that no hand-kept group claims, under the single module that imports each one. It follows the same shape as `generate-role-matrix.ts`: it rewrites content between marker comments, leaves the surrounding prose alone, and supports `--check` (used by `complete`) to report drift without writing.

## Key elements
- `checkOnly`: true when the `--check` flag is passed.
- `PAGE`, `RUNTIME_START`/`RUNTIME_END`, `DEV_START`/`DEV_END`: the target page and the two marker pairs (`<!-- dependency-map:runtime|dev:start|end -->`) delimiting the generated blocks.
- `SCAN_DIRECTORIES` (`src`, `scenarios`, `scripts`) and `SCAN_FILES` (root eslint, orval, jest and dependency-cruiser configs): the production code scanned for imports.
- `ALIAS_PREFIXES`: tsconfig path aliases (`@modules/`, `@kernel/`, and so on) that are never treated as packages.
- `readManifest()`: reads `package.json` dependencies and devDependencies.
- `walk()`: recursively lists source files, skipping `tests/` folders and `.test.`/`.spec.` files.
- `ownerOf()`: maps a file to `module:<name>`, `kernel`, `domain-primitives`, `infrastructure`, `scenarios`, `scripts` or `app`.
- `importSpecifiers()`: regex-extracts `from "x"` and `require("x")` targets, dropping relative and aliased paths.
- `packageFor()`, `isBuiltin()`, `packageRootOf()`: resolve a specifier to a declared package, detect Node built-ins, and find the installable package root (`@scope/pkg` stays whole).
- `undeclaredImportError()`: builds the error for an import that `node_modules` resolves but `package.json` doesn't declare.
- `readOwnership()`: builds a map from package name to the set of owner areas. It throws on undeclared imports.
- `soleModuleOwner()`: returns the module name if the only importer is a single `src/modules/<name>/`.
- `Row`: the table row shape (`group`, `packages`, `purpose`, `readMore`).
- `groupRows()`: rows for hand-kept groups that have at least one package present.
- `moduleOwnedRow()`: one "Owned by a module" row for ungrouped packages with a single module owner, sorted by module and then package, linking to `../modules/<module>.md`.
- `ungroupedTable()`: an "### Ungrouped" table for packages with no group and no sole module owner, listing where each is imported from.

## Relationships
- `scripts/docs/dependency-groups.ts`: supplies `DEV_GROUPS`, `RUNTIME_GROUPS`, `matchesGroup` and the `DependencyGroup` type. These are the hand-kept group definitions.
- `scripts/docs/marker-block.ts`: supplies `applyMarkerBlocks`, which rewrites the marked blocks in the page.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, imported here as `ROOT`.
- `scripts/cli.ts`: supplies `hasFlag`, used for `--check`.
- `scripts/fail-script.ts`: supplies `failScript`, the failure reporting helper.
- `src/infrastructure/adapters/cache.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are graph neighbors, but the visible portion of this file shows no direct interaction with them. The test file is excluded from the scan by design.

## Notes
- Production code only: `tests/` and `.test.`/`.spec.` files are excluded from ownership.
- Ownership is derived. Only a package's group and purpose are hand-kept.
- Packages with no group and no sole module owner land in "Ungrouped". This is visible but is not a build failure.
- An import that resolves in `node_modules` but isn't declared in `package.json` throws. This is the "D1 defect": it works only because another dependency happens to pull the package in.
- Import detection is regex-based on `from "…"` and `require("…")`, so other import forms are not detected.
- Only `src/modules/<name>/` is fine-grained enough to count as a single owner.
