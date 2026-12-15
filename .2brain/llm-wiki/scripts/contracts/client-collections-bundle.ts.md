---
source: scripts/contracts/client-collections-bundle.ts
source_sha256: 2b4cdee268e195a588c83549bf71a574828bb2d46f340748b44aeeee725f5d18
context_sha256: 1d1fc26d1c27d7d709c233e30381165bcfefa87404b27de6e69f0c50e11dbbdc
generated_at: 2026-12-14T10:15:27.055351+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/client-collections-bundle.ts

## Purpose
Generates the Bruno API client collection from the project's OpenAPI contract. The output is a generated file at the repo root. It is built on demand (via `npm run contracts:bundle -- bruno`) and is `.gitignore`d, so ~1.9 MB of derived text stays out of contract diffs. The file is configuration only: traversal, example synthesis and emitters live in `@guebbit/openapi-runnable-collections`. This file supplies the three repo-specific inputs: path ownership, example values, and rejection probes.

## Key elements
- `COLLECTION_TOOLS` — `['bruno']`. Tools a collection is generated for. The library also supports Insomnia, Postman and Mockoon.
- `COLLECTION_NAME` — `'Boilerplate API'`.
- `sections()` — builds one folder per module from `SECTION_ORDER` and `sectionPaths(name)`, dropping modules with no paths (such as the components-only `access`).
- `baseValues` (`ValueSources`) — the foundation's value table:
  - `byProperty`: seeded credentials and ids from `SUBJECTS`, plus defaults such as `locale`, `page` and `pageSize`.
  - `byOperation`: `POST /account/login` uses the admin's credentials, and `POST /account/signup` has its own body.
  - `byFormat`: email and password.
  - `pathParam`: `locale` is `en`; `id` is the user id under `/users` and the admin id otherwise.
  - `tokens`: `seedAdmin*` and `seedUser*` values that probes can reference as `{{token}}`.
- `readCollectionValues()` — narrows a loaded `scenarios/values/<module>.ts` to its `collectionValues` export and throws if it is missing.
- `loadModuleValues()` — memoised directory scan that loads every `scenarios/values/*.ts` file (sorted) by dynamic `import()`.
- `loadValues()` — merges module values into `baseValues`. Base entries win for `byProperty` and `tokens`. For `pathParam`, modules are asked first and the base answers what none of them claims.
- `modulesDeclaringProbes(modulesRoot?)` — exported. Lists module folders containing a `probes.ts`, via `modulesWith`.
- `hasProbes()` — type guard for a `{ probes: Probe[] }` export.
- `loadProbes()` — memoised dynamic import of each module's `probes.ts`, returning a `Record<moduleName, Probe[]>`. It throws if a `probes.ts` has no `probes` array.
- `generate()` — runs `generateCollections` with probes and values. It is deliberately not memoised. The visible part of the file ends partway through this function, so how the result is emitted is not covered here.

## Relationships
- `scripts/contracts/openapi-bundle.ts` — supplies `SECTION_ORDER` and `sectionPaths` for the folder layout. This file avoids importing `enabledModules` to prevent the same import cycle that the openapi bundle avoids.
- `scenarios/subjects.ts` — provides `SUBJECTS` (user and admin emails, passwords and ids) for the base values and tokens.
- `scenarios/collection-values.ts` — provides the `CollectionValues` type that each module's `scenarios/values/<module>.ts` must satisfy.
- `scripts/modules-on-disk.ts` — provides `REPO_ROOT`, `MODULES_ROOT` and `modulesWith` for the directory scans.
- `scripts/contracts/bundle-registry.ts` — a new tool name added to `COLLECTION_TOOLS` also needs a bundle registered there.
- Tests: `tests/cross-cutting/contract-bundles.test.ts`, `tests/unit/scripts/contracts/client-collections-values.test.ts` and `tests/unit/scripts/modules/new-module-needs-nothing.test.ts` cover this file and its discovery behaviour.

## Notes
- Values are limited to ids and credentials. This file cannot import a module's own fixtures (such as `scenarios/notes.ts`), because they pull in `@modules/*` code, which imports the generated `@api/` client and creates a cycle. Everything else falls back to type- and format-shaped defaults.
- Modules opt in by adding files. A `scenarios/values/<module>.ts` or a `probes.ts` is picked up by directory scan with no edit here, and deleting the module removes its entries.
- `loadProbes` and `loadModuleValues` are memoised because they read source, which cannot change mid-run. `generate` is not, since the contract may be rewritten between build phases.
- Probes cover requests that prove the API rejects things, which a spec cannot express. Tokens exist so probes do not copy fixture ids that could drift.
- Adding another tool requires three changes: add it to `COLLECTION_TOOLS`, add a bundle in `bundle-registry.ts`, and add a `.gitignore` line.
