---
source: tests/unit/scripts/scaffold/apply.test.ts
generated_at: 2026-12-14T16:49:52.848643+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/scaffold/apply.test.ts

## Purpose
Unit tests for `applyScaffold` and `refusalsFor` from the scaffold script. They run against a scratch temp directory and check what lands on disk, that existing dictionaries are respected, and that a refused scaffold writes nothing more. Formatting is stubbed out, and the real end-to-end check of a generated module is left to `npm run measure:scaffold`, which is too slow for a unit suite.

## Key elements
- `COPIED` – repo files (`.prettierrc`, `.prettierignore`) copied into each scratch root because the formatter reads them.
- `OPTIONS` – a baseline `ScaffoldOptions` (`name: 'scaffold-probe'`, tier `core`, `audit: true`, `regenerate: false`).
- `identity` – a no-op `FormatText` that returns content unchanged. Prettier cannot load under Jest.
- `beforeEach` / `afterEach` – create and remove a temp root (`mkdtempSync` under `os.tmpdir()`). The root is seeded with:
  - a `shared/locales/en.json` written inside the scratch root, which labels only `name`;
  - a `src/modules/other/openapi.yaml` written inside the scratch root, which defines a `Taken` schema.
  
  Both are created by the test setup in the temp directory, not read from the real repository.
- `describe('applyScaffold')`:
  - writes every file in `plan.files`, and checks the exact content of `authorization-roles.yaml`;
  - labels `notes` in the first module's locale file but leaves an already-labeled field alone, so a second module (`second-probe`, entity `Second`) gets empty `attributes`;
  - rejects a repeat scaffold of the same name with `/already exists/`.
- `describe('refusalsFor')`:
  - with a name that collides with the existing `Taken` schema (module `takens`), the refusal message mentions `Taken` and points at `--entity`;
  - for a fresh name it returns `[]`.

## Relationships
- `scripts/scaffold/apply.ts` – the unit under test (`applyScaffold`, `refusalsFor`).
- `scripts/scaffold/plan.ts` – `planModule` builds the plan passed to `refusalsFor`. The plan returned by `applyScaffold` supplies the file list.
- `scripts/scaffold/options.ts` – supplies the `ScaffoldOptions` type for `OPTIONS`.
- `scripts/scaffold/format-text.ts` – supplies the `FormatText` type, which the `identity` stub implements and passes to `applyScaffold`.
- `tests/support/paths.ts` – supplies `REPO_ROOT` (imported as `@tests/paths`), the source of the copied Prettier config files.

## Notes
- Each test gets a fresh scratch root, so tests do not share state. The repeat-scaffold test calls `applyScaffold` twice in the same root.
- The test titled "refuses a second scaffold… and writes nothing more" only asserts the rejection message. It does not check that the file set is unchanged.
