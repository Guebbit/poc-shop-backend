---
source: src/modules/invoicing/tests/unit/document-store.test.ts
source_sha256: 808b9078ff48ffa70abf659f033527194c494bdff4ee2886e477f5dd339d46b8
context_sha256: 5d7065571685457f5c722fec4fe773ccf183e215cd5fad25ca9526f189a99600
generated_at: 2026-12-14T12:50:44.556126+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/unit/document-store.test.ts

## Purpose
Unit tests for the invoicing document store, a private directory of finished PDFs. They check behavior through what lands on disk: only one filename shape ever reaches a path, writes are atomic, and the reaper deletes by age alone.

## Key elements
- **`beforeEach` / `afterEach`**: create a temp directory with `mkdtemp`, point `NODE_DOCUMENT_STORE_PATH` at it via `setEnvironment`, and remove it after each case.
- **`readDocument` / `writeDocument` tests**:
  - Bytes round-trip.
  - A missing document reads as `undefined`.
  - The first write creates the directory if it is missing.
  - Two concurrent writes of the same name leave only the final file (no temp files) with whole contents.
  - A table of invalid names (`../etc/passwd`, `a/b.pdf`, a name with a non-`.pdf` extension, empty string, a 90-character name, `..%2f.pdf`) is refused. `readDocument` returns `undefined`, `writeDocument` rejects with an error containing "Not a storable", and the directory stays empty.
- **`age(name, days)`**: a local helper that backdates a file's mtime with `utimes`.
- **`reapDocuments` tests**:
  - With a 30-day window, a file aged 31 days is deleted and one aged 29 days is kept. The result is `{ checked: 2, reaped: 1 }`.
  - On a store directory that doesn't exist, it returns `{ checked: 0, reaped: 0 }`.
- **`removeDocument` tests**:
  - It deletes only the named file and resolves `true`.
  - It resolves `false` for an absent file.
  - It resolves `false` for an unsafe name such as `../invoice-1.pdf`.

## Relationships
- Imports `reapDocuments`, `removeDocument`, `readDocument` and `writeDocument` from `src/modules/invoicing/providers/document-store.ts`, the module under test.
- Imports `setEnvironment` from `@tests/environment`, which the neighbor list shows as `tests/support/environment.ts`. It uses this to redirect the store's root to a per-test temp directory.

## Notes
- The tests use the real filesystem, with no mocks.
- Reaping is based on modification time. The tests seed files directly with `writeFile` and backdate them with `utimes`.
- The boundary cases are 31 days (reaped) and 29 days (kept) against a 30-day window. The exact-boundary behavior is not tested.
