---
source: src/modules/invoicing/providers/document-store.ts
source_sha256: f491e4a35bbe09b6c8ad3e9a552d794c6c1e2ade95c9c0becdefa8958be94364
context_sha256: 0d64daea734951cc2a5b0939623124cfd9b2039fe8f99b0e1163c654751a62b5
generated_at: 2026-12-14T12:47:10.482906+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/providers/document-store.ts

## Purpose
On-disk cache of finished PDFs (invoices, credit notes) so a repeat download streams a stored file instead of re-rendering with Chromium. It is not a record: the frozen invoice data in Mongo is the legal record, and a stored PDF is a regenerable, never-backed-up copy that disappears after its retention window. A PDF re-rendered after its file was reaped uses the current template, so its look can change but its numbers do not.

## Key elements
- `readDocument(name)` returns the file's bytes as a `Buffer`. It returns `undefined` if the file is absent (`ENOENT`) or the name is invalid. Any other read error is rethrown.
- `writeDocument(name, bytes)` creates the root directory if needed, then writes atomically (temp file in the same directory, then rename). It rejects with an `Error` for an invalid name.
- `reapDocuments(retentionMs)` deletes files last modified at or before `Date.now() - retentionMs`. It goes by modification time, so retention counts from render, not from last download. It returns a `ReapResult` (files checked and deleted). It is used by the nightly `reap:invoice-pdfs` job.
- `removeDocument(name)` deletes one document ahead of its window. It returns whether a file was deleted, and `false` for an invalid name. An absent file counts as success.
- Internal helpers:
  - `documentRoot()` resolves `NODE_DOCUMENT_STORE_PATH` from `documentStoreConfig()`.
  - `NAME_PATTERN` is `/^[\w-]{1,80}\.pdf$/`.
  - `resolveName()` joins a name onto the root only if it matches the pattern.

## Relationships
- `src/infrastructure/adapters/filesystem.ts` supplies `reapDirectory`, `unlinkIfPresent`, `writeFileAtomically` and the `ReapResult` type. This file adds the name validation and root path on top of them.
- `src/modules/invoicing/config.ts` supplies `documentStoreConfig()`, which provides the storage path.
- The nightly `reap:invoice-pdfs` job is referenced in the docs for `reapDocuments`. `src/modules/invoicing/jobs.ts`, `src/modules/invoicing/services/render.ts` and `src/modules/invoicing/services/retention.ts` are graph neighbors, but the file does not show how they call it.
- Tests: `src/modules/invoicing/tests/unit/document-store.test.ts` (unit), plus `src/modules/invoicing/tests/integration/retention.test.ts` and `src/modules/invoicing/tests/unit/render.test.ts` as related neighbors.

## Notes
- Names are never treated as paths. Anything not matching the slug-plus-`.pdf` shape (for example `invoice-<id>.pdf`) is refused or treated as absent, which blocks path traversal.
- The store sits outside `NODE_PUBLIC_PATH` because it holds personal and financial data. Files are plaintext on disk by design. At-rest protection is the host's job (see `docs/understand/data-protection.md`).
- The default root is dev-only. A deployment should mount a volume at the configured path.
- Because the root is read through `documentRoot()` on each call, the path follows the current config value.
