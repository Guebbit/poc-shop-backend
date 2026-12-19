---
source: tests/unit/scripts/contracts/client-collections-values.test.ts
<<<<<<< HEAD
source_sha256: 7341cf0395aea829d2f6f38967a7fa1c64901213177dd00eb3eb47ceab662600
context_sha256: 87a43a849c402290b6f1359871ff045f10a0acb7d23a86256c6031f0709366e1
generated_at: 2026-12-14T16:38:51.130667+00:00
=======
generated_at: 2026-12-19T06:37:37.210571+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/client-collections-values.test.ts

## Purpose
<<<<<<< HEAD
Unit test for how the generated API client collection (the `bruno` output) takes the request values it puts in a document. It checks that the foundation's own values come first and that each `scenarios/values/<module>.ts` file adds to them. It does this through `collectionContent`, the single entry point the loader sits behind, against a scratch repo root.

## Key elements
- `roots` – list of scratch directories created during the run. `afterAll` removes them.
- `ROOT_CONTRACT` – a one-path OpenAPI 3.1 document (`POST /samples`, operationId `createSample`). Its request body requires `sampleName` and `email`, and the values decide what goes in them.
- `jest.mock('.../scripts/modules-on-disk')` – keeps the real module but overrides `REPO_ROOT` to a fresh temp directory containing `shared/contracts`, and makes `modulesWith` return `[]`, so no module has probes.
- `collection(files)` – resets the module registry, because the loader caches what it found. It then writes the contract to `shared/contracts/openapi.root.yaml` and `openapi.yaml`. If any files are given, it creates `scenarios/values/` and writes them. Finally it imports `client-collections-bundle` and returns `collectionContent('bruno')`.
- Test 1 – writes several values files in the scratch folder and checks that they merge in name order, with a later file winning over an earlier one. The foundation's own `email` value cannot be overridden by a module. A non-`.ts` file (`notes.md`) is ignored.
- Test 2 – with no values folder, the document holds only the foundation's values. It checks that the folder does not exist, that `createSample` is present, and that the foundation email is used.

## Relationships
- `scenarios/subjects.ts` – supplies `SUBJECTS`, whose user email is the foundation value the tests expect in the output.
- `scripts/contracts/client-collections-bundle.ts` – the code under test, imported dynamically for `collectionContent`.
- `scripts/modules-on-disk.ts` – partially mocked to redirect `REPO_ROOT` and empty `modulesWith`.
- `scripts/db/index-sync.ts` and `src/infrastructure/adapters/orphaned-images.ts` – not referenced in this file.

## Notes
- Each case builds its own scratch root. `jest.resetModules()` plus dynamic imports are needed so the loader's memoized result and the mocked `REPO_ROOT` do not leak between cases.
- The values files are written as `export const collectionValues = { byProperty: { ... } }`.
=======
Unit test for the values that the generated API client collection puts in a request. It checks the foundation's own table first, then what each `scenarios/values/<module>.ts` file adds under it. It reaches the loader only through `collectionContent` from `client-collections-bundle.ts`. The repo root is replaced with a scratch tree, so the output reflects only what the loader found.

## Key elements
- `roots` – the scratch directories created during the run. `afterAll` removes them.
- `ROOT_CONTRACT` – an inline OpenAPI 3.1 document with one path, `POST /samples` (`createSample`). Its request body requires `sampleName` and `email`, and the values decide what they contain. The root document owns the path, so no module folder is needed.
- `jest.mock('scripts/modules-on-disk')` – keeps the real module but overrides two exports. `REPO_ROOT` becomes a fresh temp directory (`collection-values-*`) containing `shared/contracts`. `modulesWith` always returns `[]`, so no module has probes.
- `collection(files)` – the test helper. It does the following:
  1. Calls `jest.resetModules()` because the loader remembers what it found.
  2. Writes `ROOT_CONTRACT` to `shared/contracts/openapi.root.yaml` and to `openapi.yaml`.
  3. Creates `scenarios/values/` only if `files` is non-empty, and writes the given files into it.
  4. Imports the bundle and returns `collectionContent('bruno')`.
- Test cases:
  - Values files merge in name order, and a later file wins. Two inline test files (named `a.ts` and `b.ts` in the scratch folder) both set `sampleName`, and the later one overrides the earlier. Non-`.ts` files such as `notes.md` are ignored. The foundation answers `email` itself, and a module's `email` cannot replace it.
  - With no values folder, the document holds only the foundation's values. The test asserts the folder doesn't exist, `createSample` is present, and the foundation's email is present.

## Relationships
- `scenarios/subjects.ts` – supplies `SUBJECTS`, whose `user.email` is the foundation value the assertions expect to see.
- `scripts/contracts/client-collections-bundle.ts` – the unit under test, through its `collectionContent` export.
- `scripts/modules-on-disk.ts` – partially mocked. `REPO_ROOT` and `modulesWith` are replaced and the rest stays real.
- `scripts/db/index-sync.ts` and `src/infrastructure/adapters/orphaned-images.ts` – are graph neighbors, but the file doesn't use them directly.

## Notes
- Every call to `collection` resets modules and imports a fresh `REPO_ROOT`. The `jest.mock` factory runs again for each reset, so each case gets its own scratch root.
- The second test reads the scratch path from `roots.at(-1)`.
- The asserted strings `from-a` and `from-b` are literal markers. The `from-a` check also covers `notes.md`, whose content is `sampleName: from-a-note`.
>>>>>>> core
