---
source: src/modules/account/services/export-store.ts
source_sha256: 2454d2cfa98874d97747b274173e5914a45bfc367201765b4b8f88bd7cc87409
context_sha256: 65d3008998f3c718842d1f782c3fc6106192af8cd8ff7c8accf2db0b664f19ef
generated_at: 2026-12-14T11:37:03.413356+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/export-store.ts

## Purpose
Disk storage for built personal-data exports. A file is kept until it is downloaded or expires. It is streamed in both directions (written piece by piece, read as a stream), so the whole file is never held in memory. It is not a record: the Mongo row says who owns an export and whether it is ready, and the file is a regenerable copy that is never backed up.

## Key elements
- `writeExport(name, produce)`: builds a file atomically. `produce` receives an `append(text)` function. The file is renamed to its final name only if `produce` resolves. A failed build leaves nothing behind. It rejects for an invalid name.
- `openExport(name)`: returns a read stream, or `undefined` if the file is absent (`ENOENT`) or the name is invalid. Other errors are rethrown.
- `removeExport(name)`: deletes one file and returns whether a file was actually deleted. An invalid name returns `false`.
- `reapExports(retentionMs)`: deletes files last modified at or before `now - retentionMs`, and returns a `ReapResult` (files checked and deleted). It backs `reap:account-exports` and cleans up files no record points at any more, such as abandoned temporary files.
- `AppendExport`: the type of the `append` callback, `(text: string) => Promise<void>`.
- Internal helpers: `exportRoot()` resolves `NODE_ACCOUNT_EXPORT_STORE_PATH`. `NAME_PATTERN` is `/^[\w-]{1,80}\.json$/`. `resolveName` maps a valid name to a path inside the root. `produceInto` opens the temp file and always closes it.

## Relationships
- `src/infrastructure/adapters/filesystem.ts`: supplies `writeFileAtomically`, `unlinkIfPresent`, `reapDirectory` and the `ReapResult` type. This file adds name validation and the root directory on top of them.
- `src/modules/account/config.ts`: `exportStoreConfig()` provides the storage root path.
- `src/modules/account/services/export-job.ts`, `src/modules/account/services/export-rows.ts`, `src/modules/account/services/export.ts`: sibling export services in the same flow. Their role is inferred from their names, because the file does not import them.
- `src/modules/account/tests/unit/export-store.test.ts`: the unit tests for this module.
- `src/infrastructure/config/fields.ts`: a graph neighbor, but this file does not use it directly.

## Notes
- Safety against path traversal comes from `NAME_PATTERN`. A name that does not match is never joined onto a path. Names are things like `<recordId>.json`.
- The root must be outside `NODE_PUBLIC_PATH`. Files are plaintext on disk by design, and at-rest protection is the host's job. The default path is for dev only, so mount a volume in deployments.
- Back-pressure comes from awaiting `FileHandle#write`, so no drain handler is needed.
- The file's header contrasts this store with `document-store.ts`, which is not streamed.
- Retention is judged by modification time, so a file's age counts from when it was built.
- A delete racing the reaper is expected, and an absent file is not an error.
