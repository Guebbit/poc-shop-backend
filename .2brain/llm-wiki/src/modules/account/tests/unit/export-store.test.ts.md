---
source: src/modules/account/tests/unit/export-store.test.ts
source_sha256: 75b3baf46bd3caf6cca8e4facf48acbadbd60d4fa694f0b7f6c934ad6acbd8e5
context_sha256: fe973fa96377fe3cc3d7ac90e7dc91b576d1420fa4a5fe04a609dc4822aa6a07
generated_at: 2026-12-14T11:58:29.820465+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/export-store.test.ts

## Purpose
Unit tests for the account export store, a private directory of built exports that are written and read as streams. The tests check behavior on disk: names that don't match the one storable shape never reach a path, builds are atomic (a failed build leaves nothing), and the reaper deletes by age only.

## Key elements
- **`root` / `beforeEach` / `afterEach`**: Each test makes a fresh temp directory (`mkdtemp`) and points `NODE_ACCOUNT_EXPORT_STORE_PATH` at it with `setEnvironment`. The directory is removed after each test.
- **`readBack(name)`**: Helper that opens an export and returns its contents as text, or `undefined` if none is stored.
- **`age(name, days)`**: Helper that backdates a stored file's mtime with `utimes`.
- **`writeExport and openExport`** tests:
  - Appended chunks round-trip in order.
  - Opening an export that was never stored gives `undefined`.
  - The first write creates the missing directory.
  - A build that throws leaves the directory empty, and the original error is rethrown.
  - A reader opening the file mid-build gets `undefined`. The file only appears once the build finishes.
  - A table of bad names is refused: a path-traversal name, a name containing a slash, a name with a non-`.json` extension, an empty string, an over-long name, and a percent-encoded traversal name. `openExport` returns `undefined`, `writeExport` rejects with "Not a storable", and `removeExport` returns `false`. Nothing is written.
- **`removeExport`** tests: Returns `true` when it deletes a stored export, and `false` when the export is already gone.
- **`reapExports`** tests:
  - With a 7-day window, a file aged 8 days is deleted and one aged 6 days is kept. The result is `{ checked: 2, reaped: 1 }`.
  - A store that was never written returns `{ checked: 0, reaped: 0 }`.

## Relationships
- Tests `openExport`, `writeExport`, `removeExport` and `reapExports` from `src/modules/account/services/export-store.ts`.
- Uses `setEnvironment` from `tests/support/environment.ts` (imported as `@tests/environment`) to redirect the store path to the temp directory.

## Notes
- The tests assert only on files in the temp directory, not on internals. They use `readdir` to check that nothing is left behind.
- The reaper tests create files directly with `writeFile`, not through `writeExport`.
- The tests show that `reapExports` takes its window in milliseconds and decides by modification time.
