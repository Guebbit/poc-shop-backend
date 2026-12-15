---
source: tests/unit/infrastructure/persistence/versioning.test.ts
source_sha256: bdab208009f5f49fb3a6af16c2d015055228789e4af460dc3a697187c72f9f28
context_sha256: 1ab81027077e519e7b559a045e7573bbfa32bc8a490ecaae6e2da64a0182e03b
generated_at: 2026-12-14T16:29:27.143431+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/versioning.test.ts

## Purpose
Unit tests for `@infrastructure/persistence/versioning`, which defines a row's version (an `editRevision` counter) and the precondition (an `If-Match`-style entity-tag check) that a write is checked against. The tests use hand-built plain documents and mock write functions, so they exercise the accept/refuse/fence decision logic rather than Mongoose itself.

## Key elements
- **Fixtures**: `REVISION` (7), `DIGEST`, `loaded()` (a document with a counter), `unversioned()` (no counter), and `on(...etags)` (a `Precondition` on `row-1`).
- **`versionOf`**: reads `editRevision` only when it is an integer number (0 is valid). It ignores `updatedAt` and returns `undefined` for non-objects, strings, missing, or non-integer/NaN counters.
- **`carryVersion`**: lets a reshaped object report the source row's version without changing the object's own shape. It survives repeated reshaping and does nothing when the source has no version.
- **`etagOf` / `versionOfTag`**: `etagOf(7, 'abc123')` gives `"7.abc123"`, a quoted strong tag. `versionOfTag` reads the edit part back and returns `undefined` for weak (`W/`), malformed, or unquoted tags.
- **`fencedSave`**: wraps a save under the active precondition (opened with `runWithPrecondition`).
  - Runs the write untouched when no precondition is open or when it names another row.
  - On a matching tag, sets a `$where` fence of `{ editRevision: <loaded counter> }` during the write and removes it afterwards, whether the write succeeded or failed. A row with no counter is fenced on `null`.
  - Accepts any one of several tags and compares only the edit part, so an old digest still writes.
  - Throws `PreconditionFailedError` without writing for a stale or weak tag, or for an unversioned row unless the header was `*` (`etags: 'any'`).
  - Maps Mongoose `DocumentNotFoundError` and `VersionError` to `PreconditionFailedError`. Other errors pass through unchanged.
  - Checks only the first save of a row within a precondition.
- **`checkedDelete`**: applies the same precondition check and `$where` fence to deletes. It throws `PreconditionFailedError` on a stale tag, or when the fenced delete reports `deletedCount: 0` under a precondition. With no precondition, a zero count is not a conflict.
- **`preconditionFilter(key, field)`**: builds a query filter from the active precondition.
  - Matching tags give `{ editRevision: { $in: [...] } }`.
  - Version 0 also matches `null`.
  - A header with no version of ours gives `$in: []`.
  - `*`, no precondition, or another row's key gives `{}`.
  - Its first call uses up the precondition, so later calls return `{}`.
- **`filterOn`**: local helper that runs `preconditionFilter` inside `runWithPrecondition`.

## Relationships
Tests only `src/infrastructure/persistence/versioning.ts`. It imports `carryVersion`, `checkedDelete`, `etagOf`, `versionOfTag`, `fencedSave`, `PreconditionFailedError`, `preconditionFilter`, `runWithPrecondition`, `versionOf` and the `Precondition` type via the `@infrastructure` alias.

## Notes
- The fence is a `$where` property on the document. Tests read it with `Reflect.get` from inside the write callback, because it is gone once the write settles.
- The precondition is single-use: both `fencedSave` and `preconditionFilter` check only the first call, because a later save sees a version the caller never saw.
- `If-Match` semantics apply: strong comparison only, and `*` is represented as `etags: 'any'`.
