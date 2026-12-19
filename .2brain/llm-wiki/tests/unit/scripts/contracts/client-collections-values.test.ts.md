---
source: tests/unit/scripts/contracts/client-collections-values.test.ts
generated_at: 2026-12-19T12:47:41.768606+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/client-collections-values.test.ts

## Purpose
Unit test for the values that the generated API client collection puts in a request. It checks the foundation's own table first, then what each `scenarios/values/<module>.ts` file adds under it, as built by `client-collections-bundle.ts`. It does this through `collectionContent`, using a scratch repo root, so the output reflects only what the loader found.

## Key elements
- `roots`: list of scratch directories created during the run. `afterAll` removes them.
- `ROOT_CONTRACT`: a minimal OpenAPI 3.1 document with one path, `POST /samples` (`operationId: createSample`). Its request body requires `sampleName` and `email`, and the values decide what goes in them.
- `jest.mock('scripts/modules-on-disk')`: keeps the real module but overrides two exports. `REPO_ROOT` points to a fresh temp dir containing `shared/contracts`, and `modulesWith` always returns `[]`, so no module has probes.
- `collection(files)`: resets modules, imports the mocked `REPO_ROOT`, and registers it in `roots`. It writes the root contract to `shared/contracts/openapi.root.yaml` and `openapi.yaml`. It then writes the given values files into `scenarios/values/` (only if any are given). Finally it imports `collectionContent` and returns `collectionContent('bruno')`.
- Test 1, merge order: two values files, written to the scratch folder, both set `collectionValues.byProperty.sampleName`. The output contains the value from the later-named file and not the earlier one, so files merge in name order and a later one wins. A non-`.ts` file (`notes.md`) is ignored.
- Test 1, foundation precedence: the earlier-named values file also sets `email`, but the output contains the foundation's email and not the module's `module@example.test`, so the foundation's answer for `email` cannot be overridden by a module.
- Test 2, no values folder: the `scenarios/values` folder is not created. The output still contains `createSample` and the foundation email, and none of the module values.

## Relationships
- `scripts/contracts/client-collections-bundle.ts`: the unit under test. It is imported dynamically after the module registry is reset, because the loader remembers what it found.
- `scripts/modules-on-disk.ts`: partly mocked. `REPO_ROOT` is redirected to the scratch tree and `modulesWith` returns nothing. The rest of the real file is kept.
- `scenarios/subjects.ts`: provides `SUBJECTS`, whose `user.email` is the foundation value the assertions look for.
- `scripts/db/index-sync.ts` and `src/infrastructure/adapters/orphaned-images.ts`: the file does not import or reference either one.

## Notes
- The values files are plain TypeScript strings that export `collectionValues`. They are written to disk and loaded by the real bundle code, not mocked.
- The temp root is created inside the `jest.mock` factory, which runs again after each module reset. That is why each `collection()` call gets its own root and registers it for cleanup.
- Test 2 reads `roots.at(-1)` to check that the values folder does not exist.
