---
source: tests/unit/scripts/scaffold/apply.test.ts
source_sha256: 2367d087cf7ea2f0bedf3aa39666c47a02782ea9c886749f255964a335ff3028
context_sha256: 9b60aa2b92dbff7da7082803db35540d070626a02e44881233d61c890a670fd7
generated_at: 2026-12-15T06:47:20.062293+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/scaffold/apply.test.ts

## Purpose
Unit tests for `applyScaffold` and `refusalsFor`. They run against a scratch root in the OS temp dir and check what lands on disk, that a repeat scaffold is refused, and how refusals are reported. Formatting is stubbed out. The module doc says the repo's own checks over a generated module are in `npm run measure:scaffold`, which is too slow for a unit suite.

## Key elements
- **`COPIED`**: `.prettierrc` and `.prettierignore`. `beforeEach` copies them from `REPO_ROOT` into the scratch root, because the formatter reads them.
- **`OPTIONS`**: a baseline `ScaffoldOptions` with name `scaffold-probe`, tier `core`, `audit: true` and `regenerate: false`.
- **`identity`**: a `FormatText` stub that returns the content unchanged. Prettier cannot load under Jest.
- **`beforeEach` / `afterEach`**: create a temp root, then delete it. The root is seeded with:
  - A shared dictionary under the scratch root (`shared/locales/`) that labels only `name`.
  - A contract fragment for an existing module (`src/modules/other/`) that defines a `Taken` schema. These paths exist only in the scratch root, not in the real repo.
- **`describe('applyScaffold')`**:
  - Every planned file exists after the call.
  - `authorization-roles.yaml` has the expected exact content.
  - A field that no on-disk dictionary labels (`notes`) gets labelled in the new module's locale dictionary.
  - A second scaffold (`second-probe`, entity `Second`) is not given a label that another module already has.
  - Scaffolding the same name twice rejects with `/already exists/`.
- **`describe('refusalsFor')`**:
  - A name whose schema collides with `Taken` produces a refusal that mentions `--entity`.
  - A fresh name returns `[]`.

## Relationships
- Imports `applyScaffold` and `refusalsFor` from `scripts/scaffold/apply`. Those are the units under test.
- Uses `planModule` from `scripts/scaffold/plan` to build a plan for the `refusalsFor` tests.
- Uses the `ScaffoldOptions` type from `scripts/scaffold/options` for its fixtures.
- Uses the `FormatText` type from `scripts/scaffold/format-text`, and replaces the real formatter with `identity`.
- Imports `REPO_ROOT` from `@tests/paths`, which resolves to `tests/support/paths.ts`. It is used to locate the Prettier config files to copy.

## Notes
- The `refusalsFor` "takens" test only works because the seeded scratch-root contract fragment defines `Taken`.
- The test title for the duplicate case says it "writes nothing more", but the assertion only checks that the call rejects with `/already exists/`.
- The second `applyScaffold` call in the labelling test expects `validation.attributes` to be `{}`. This relies on the first module's `notes` label being visible on disk.
