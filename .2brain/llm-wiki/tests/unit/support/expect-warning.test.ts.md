---
source: tests/unit/support/expect-warning.test.ts
source_sha256: 6bc8d33be9ed59f5664c0fffdf3d639a320a684b3f4bdff4109f871b1331a6f2
context_sha256: 136fa0abf5af8563d379d67bc507812d06c78d971066db61ebf4c19e98898a6e
generated_at: 2026-12-14T16:52:49.796869+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/expect-warning.test.ts

## Purpose
Unit tests for the warning watcher in `tests/support/expect-warning.ts`, which fails a test case on any undeclared warning. Each case drives a watcher against a fake console and a private emitter rather than the real ones the setup file already watches, so any failure is attributable to the watcher itself and not a leak from the harness.

## Key elements
- `watched()`: test helper. Builds spy-based `warn`/`error` console, a private `on`/`off`/`emit` emitter backed by a `Set` of listeners, creates a watcher via `createWarningWatcher(target, emitter)`, and starts it. Returns `{ target, original, emitter, listeners, watcher }`.
- `describe('createWarningWatcher')`: covers the watcher's behavior:
  - `finish()` throws `Unexpected warning: ...` for an undeclared `console.warn`, `console.error` (an `Error` argument is read by its message), or process warning (e.g. a `DeprecationWarning`).
  - `watcher.expect()` declarations are accepted by substring or by pattern (a regular expression).
  - A declared warning that never fires makes `finish()` throw `Declared warning never fired: ...`.
  - Calls still reach the wrapped console (`original.warn` is called).
  - `finish()` restores the console methods and removes all listeners.
  - `start()` resets state, so a prior case's warnings don't carry over.
- `describe('the real process')`: uses the real `expectWarning` with `process.emitWarning`, both asynchronously (waits a `process.nextTick`) and synchronously (checked when the case ends).
- `describe('expectWarning')`: declares a warning on the setup file's watcher, then provokes a real `console.warn` (with an eslint-disable for `no-console`).

## Relationships
- Imports `createWarningWatcher` and `expectWarning` from `@tests/expect-warning`, which maps to `tests/support/expect-warning.ts`, the module under test.
- The last two `describe` blocks rely on the global watcher that the setup file runs, which `expectWarning` declares against.

## Notes
- The fake-console cases never touch the real `console` or `process`, so they can't trip the global watcher.
- The "real process" and `expectWarning` cases intentionally emit real warnings and depend on the declaration to pass.
