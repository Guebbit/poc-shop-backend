---
source: src/modules/account/services/export-rows.ts
source_sha256: 6beba9a1fa01ef0b8db16f1212374f046296e9a8df03fa8d017dcb3122ca2a9c
context_sha256: 8bc51dd1548eb24638b1bc5080773cc5ae7ca7f46d3bc651cfee2777aa97a05a
generated_at: 2026-12-14T11:36:49.744284+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/export-rows.ts

## Purpose
Handles deletion of account export rows and their files. It holds the single row-and-file delete shared by the request flow, the erasure path and the reaper, plus the nightly reaper itself. It is kept apart from `./export.ts` so the module barrel can publish the reaper without also publishing the build code, which reaches every sibling's data.

## Key elements
- **`removeRow(row)`**: Deletes the export's file via `removeExport(row.file)`, then deletes the row via `accountExportRepository.deleteById(String(row._id))`. The file goes first because a row with no file is harmless (the reaper clears it). A file with no row is invisible to the account and to everything except the age sweep.
- **`reapExpiredExports()`**: The nightly `reap:account-exports` job. It repeatedly calls `findExpired(new Date(), REAP_BATCH)` and runs `removeRow` on each due row. It stops when a batch is empty or smaller than `REAP_BATCH`. Then it calls `reapExports(exportRetentionMs())` to sweep files that no row points at. It returns `{ rows, files }`: the number of rows deleted and the number of stray files the sweep deleted.
- **`REAP_BATCH`**: Internal constant (200). It is the number of due rows fetched per query.

## Relationships
- **`src/modules/account/services/export-store.ts`**: Supplies `removeExport` (deletes one file) and `reapExports` (the age-based sweep of stray files).
- **`src/modules/account/config.ts`**: Supplies `exportRetentionMs()`, the retention passed to the file sweep.
- **`src/modules/account/repository.ts`**: Supplies `accountExportRepository` (`findExpired`, `deleteById`) and the `AccountExportRow` type.

## Notes
- Rows are deleted in parallel within a batch (`Promise.all`). Batches run one after another.
- The sweep for stray files runs only after all expired rows are drained.
- The reaper has no explicit error handling. If a `removeRow` rejects, the whole run rejects.
- The module doc points to `docs/modules/account.md#data-export`.
