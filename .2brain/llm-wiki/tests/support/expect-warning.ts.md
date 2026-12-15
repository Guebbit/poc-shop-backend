---
source: tests/support/expect-warning.ts
source_sha256: c4776dfbdfe94736761e797a70971b1324ce77341ba32d0caff6aced7fbef687
context_sha256: 21be3f3d2181a7b85124ec0114d93e9d0779142aa5193a3adbe0e4acdf46aba1
generated_at: 2026-12-14T16:00:42.004605+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/expect-warning.ts

## Purpose
Test-support module that fails any test case that emits an unexpected warning: `console.warn`, `console.error`, or a `process` `'warning'` event (e.g. DeprecationWarning, MaxListenersExceededWarning). A case that expects a warning must declare it with `expectWarning`. A declared warning that never fires also fails the case. The file's header says it replaces `jest-fail-on-console`, which has no must-fire check and cannot see process warnings.

## Key elements
- `WarningMatcher`: a `string` (substring match) or `RegExp`.
- `ConsoleTarget` / `WarningEmitter`: narrow interfaces for the console (`warn`, `error`) and the process (`on`/`off` for `'warning'`). They let the watcher run against fakes.
- `createWarningWatcher(target, emitter)`: factory returning `{ start, expect, finish }`.
  - `start()`: clears recorded warnings and declarations, wraps `warn` and `error` on the target, and subscribes to `'warning'` events. The wrapped methods record each call and then call the original, so output still prints.
  - `expect(matcher)`: adds a declared matcher.
  - `finish()`: unsubscribes, restores the original console methods, then throws one `Error` if there are unexpected warnings (no declared matcher matches) or unfired declarations (no warning matches). Each is reported on its own line.
- `warnings`: the shared watcher instance, built with the real `console` and `process`.
- `expectWarning(matcher)`: the function test cases call to declare an expected warning on the shared watcher.

## Relationships
- `tests/support/setup-fail-on-warning.ts`: starts and finishes the shared `warnings` watcher around every case (per the header comment).
- `tests/unit/support/expect-warning.test.ts`: tests this module. The injectable `target` and `emitter` parameters exist so the watcher can be tested against fakes.
- `tests/support/routes.ts` and `tests/unit/scripts/pairing/spec-identity.test.ts`: listed as graph neighbors, but this file shows no direct interaction with them.

## Notes
- Matching uses only the warning text. The source label (`console.warn`, `DeprecationWarning`, etc.) appears only in the failure report.
- Console arguments are joined with spaces. An `Error` argument contributes its `message`. Other arguments go through `util.format`.
- A case that spies on the console itself sits on top of this watcher, so its calls never reach it. That case keeps its own control of what it expects.
- A single warning may satisfy several declarations, and a matcher may match several warnings. Counts are not checked.
- Call `expectWarning` only from within a running case. `start()` resets declarations, so anything declared outside a case is lost.
