---
source: src/infrastructure/adapters/filesystem.ts
source_sha256: c0d573b85e18894f0c81b3e06be3455668f19165ac85364c76618aee9664ab1f
context_sha256: d5deabf1c7a8c28bd10c4dcca2db2f55a0b69eb16a30bfdb765f3d89fca0f8bf
generated_at: 2026-12-14T10:47:40.888280+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/filesystem.ts

## Purpose
Small, dependency-light filesystem helpers that other disk-touching adapters build on: a cross-mount move, a never-throwing delete, an atomic write, a path-separator normalizer, and two directory sweeps (age-based and reference-based). It centralizes the EXDEV fallback and the log-and-swallow pattern so they aren't re-derived elsewhere.

## Key elements
- `moveFile(source, destination)`: tries `rename`; on `EXDEV` only, falls back to `copyFile` then `unlink` (so a crash leaves a stale source rather than a lost upload). Any other error, and any failure of the move, **throws**. The destination directory must exist.
- `deleteFile(filePath)`: wraps the toolkit's `deleteFile` from `@guebbit/js-toolkit`. Errors are logged at `error` level via `logger` and never thrown. Used to clean up multer uploads after failed validation.
- `unlinkIfPresent(filePath, message, fields)`: unlinks a file and resolves `true` if deleted. `ENOENT` is treated as success-without-log (resolves `false`). Any other error is logged as a warning, using the caller-supplied `message` and `fields`, and also resolves `false`. Never throws.
- `writeFileAtomically(target, write)`: calls `write` with a sibling temp path (`<target>.<12 hex chars>.tmp`), then renames it over `target`. On failure it removes the temp file via `unlinkIfPresent` and rethrows the original error.
- `toPosixPath(value)`: replaces every `\` with `/`. Used instead of `path.posix.normalize()`, which leaves backslashes alone.
- `ReapResult`: `{ checked, reaped }` counts returned by the sweeps.
- `reapDirectory(root, cutoffMs, label)`: deletes regular files directly under `root` whose `mtimeMs <= cutoffMs`. A missing `root` is logged at info level and reported as `{ checked: 0, reaped: 0 }`. Subdirectories are skipped. Files that vanish mid-sweep (`ENOENT`) are ignored. Other errors propagate.
- `pruneUnreferenced(root, keep, minAgeMs = 0)`: deletes regular files directly under `root` whose basename isn't in `keep`. Files younger than `minAgeMs` are spared. A missing `root` yields zero counts silently. Subdirectories are skipped.

## Relationships
- Imports `logger` from `src/infrastructure/adapters/logger.ts` for all error, warn and info output.
- Imports `deleteFile` from `@guebbit/js-toolkit` and wraps it.
- The doc comments tie it to other parts of the codebase:
  - **Uploads:** `moveFile` and `deleteFile` serve the upload flow (multer, tmpfs staging, public volume). `src/infrastructure/http/middlewares/upload.ts` and `docs/understand/defences/files-and-uploads.md` are the likely related upload code and doc.
  - **Stores and jobs:** `reapDirectory` is described as serving the `reap:quarantine` retention reaper, and `pruneUnreferenced` as serving `reap:orphaned-images`. `src/app/jobs.ts` is the likely job registration point.
  - **Adapters and services:** `image-store.ts`, `remote-image.ts`, `export-store.ts` and `document-store.ts` are listed as graph neighbors and likely consumers. The file itself doesn't say which helper each uses.
  - **Docs:** `docs/understand/defences/runtime.md` is also a graph neighbor.

## Notes
- Throwing vs. swallowing is deliberate: `moveFile` and `writeFileAtomically` throw, because a failed move or write means the data isn't where the database expects. `deleteFile` and `unlinkIfPresent` never throw.
- `deleteFile` logs the `Error` nested under `error`, never spread into fields. This keeps `redactFormat` and `serializeError` in control of stack traces in production logs.
- Atomic write relies on `rename` being atomic within one directory on POSIX. The random temp suffix keeps concurrent writers of the same name from colliding.
- Both sweeps are flat only: no recursion. `pruneUnreferenced` applies the age check only when `minAgeMs > 0`. If `stat` fails with anything but `ENOENT`, it logs a warning and leaves the file.
- `reapDirectory` doesn't use `unlinkIfPresent` and doesn't catch unlink errors other than `ENOENT`, so one failing file rejects the whole sweep.
- `// Stryker disable` comments mark log calls excluded from mutation testing.
