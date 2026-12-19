---
source: src/infrastructure/adapters/filesystem.ts
source_sha256: c0d573b85e18894f0c81b3e06be3455668f19165ac85364c76618aee9664ab1f
context_sha256: db15474b18c17cd308a011c5800aa8e19b996b4b4eed1a1c9beb12aa61932c64
generated_at: 2026-12-19T10:54:40.487456+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/filesystem.ts

## Purpose
Small, dependency-light filesystem helpers shared by the other disk-touching adapters. It centralizes a cross-mount move (the `EXDEV` fallback), delete helpers that log instead of throwing, an atomic write, a URL-path converter, and two directory sweeps (age-based and reference-based). Adapters use these instead of re-implementing each pattern.

## Key elements
- `moveFile(source, destination)`: tries `rename`. On `EXDEV` only, it copies and then unlinks the source. Copy comes first, so a crash leaves a stale staged file rather than a lost upload. It **throws** on failure. The destination directory must already exist.
- `deleteFile(filePath)`: wraps the toolkit's `deleteFile` from `@guebbit/js-toolkit`. Errors go to `logger.error` and are never thrown. It is meant for cleaning up multer uploads after a failed request.
- `unlinkIfPresent(filePath, message, fields)`: unlinks a file and resolves to `true` if it was deleted. `ENOENT` is treated as success-without-logging and returns `false`. Any other error logs a warning built from the caller's `message` and `fields`, then returns `false`. It never throws.
- `writeFileAtomically(target, write)`: passes a sibling temp path (`target.<random hex>.tmp`) to the caller's `write` callback, then renames it over `target`. If the write or rename fails, it removes the temp file and rethrows the original error.
- `toPosixPath(value)`: replaces every `\` with `/`.
- `ReapResult`: `{ checked, reaped }` counts returned by the sweeps.
- `reapDirectory(root, cutoffMs, label)`: deletes regular files directly under `root` whose `mtime` is at or before `cutoffMs`. A missing `root` is logged at info level and reports zero. Subdirectories are skipped. A file that vanishes mid-sweep (`ENOENT`) is ignored. Other errors propagate.
- `pruneUnreferenced(root, keep, minAgeMs = 0)`: deletes files directly under `root` whose basename is not in the `keep` set. A missing `root` yields an empty result. Files younger than `minAgeMs` are spared. If a file can't be stat'ed for any reason other than `ENOENT`, it is left in place and a warning is logged.

## Relationships
- Uses `src/infrastructure/adapters/logger.ts` for all error, warn and info logging.
- Uses `@guebbit/js-toolkit` for the underlying `deleteFile` implementation.
- The doc comments name the intended callers:
  - Upload handling (cleanup after validation failures, and the cross-mount move from tmpfs staging to the public directory) relates to `src/infrastructure/http/middlewares/upload.ts`.
  - `reapDirectory` serves the `reap:quarantine` retention reaper.
  - `pruneUnreferenced` serves `reap:orphaned-images` (promoted images and thumbnails).
- The other graph neighbors (`src/app/jobs.ts`, `src/infrastructure/adapters/image-store.ts`, `src/infrastructure/adapters/remote-image.ts`, `src/modules/account/services/export-store.ts`, `src/modules/invoicing/providers/document-store.ts`) are related through the dependency graph. The file's source doesn't show which helpers each one uses.

## Notes
- Failure handling differs on purpose. `moveFile` and `writeFileAtomically` throw, because a failed move or write means the stored data is wrong. `deleteFile` and `unlinkIfPresent` swallow errors and log them.
- `deleteFile` keeps the `Error` nested under the `error` key. The comments say this lets `redactFormat`/`serializeError` keep stacks and container paths out of production logs.
- `writeFileAtomically` relies on `rename` being atomic within a single directory on POSIX. The temp file sits beside the target for that reason.
- `toPosixPath` is a literal replace. The comments say it's safe because upload filenames are random hex and never contain a backslash.
- The `minAgeMs > 0` check in `pruneUnreferenced` means that with no grace period, a file stamped in the same millisecond is not treated as young.
- Both sweeps are flat. They don't recurse into subdirectories.
