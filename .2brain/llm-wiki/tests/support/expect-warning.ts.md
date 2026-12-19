---
source: tests/support/expect-warning.ts
source_sha256: c4776dfbdfe94736761e797a70971b1324ce77341ba32d0caff6aced7fbef687
<<<<<<< HEAD
context_sha256: 21be3f3d2181a7b85124ec0114d93e9d0779142aa5193a3adbe0e4acdf46aba1
generated_at: 2026-12-14T16:00:42.004605+00:00
=======
context_sha256: e9e96d6492445a1fd0b072edd89efcaab355da191b1cd4e2108575b572371503
generated_at: 2026-12-19T06:32:28.885234+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/support/expect-warning.ts

## Purpose
<<<<<<< HEAD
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
=======
Makes an unexpected warning fail the test case that caused it, unless the case declared it with `expectWarning`. It watches `console.warn`, `console.error`, and `process` `'warning'` events (such as a DeprecationWarning or MaxListenersExceededWarning). A green run would otherwise hide all three. It is used instead of `jest-fail-on-console` because that library has no must-fire check and can't see process warnings.

## Key elements
- `WarningMatcher`: a substring or a `RegExp` that a declared warning is matched against.
- `ConsoleTarget` and `WarningEmitter`: minimal interfaces for the console (`warn`, `error`) and the process (`on`/`off` for `'warning'`). They let the watcher be tested against fakes.
- `createWarningWatcher(target, emitter)`: builds a watcher for a single case. It returns:
  - `start()`: clears state, wraps `warn` and `error` so each call is recorded and then passed through to the original, and subscribes to process warnings.
  - `expect(matcher)`: declares an expected warning.
  - `finish()`: unsubscribes, restores the console methods, and throws an `Error` if any warning was undeclared or any declaration never fired.
- `warnings`: the single shared watcher, built on the real `console` and `process`.
- `expectWarning(matcher)`: the function a test calls. It forwards to `warnings.expect`.

## Relationships
- `setup-fail-on-warning.ts` starts and finishes the shared `warnings` watcher around every case. A case reaches the watcher only through `expectWarning`.
- `tests/unit/support/expect-warning.test.ts` tests this module.
- `tests/unit/scripts/pairing/spec-identity.test.ts` and `tests/unit/scripts/testing/machine-budget.test.ts` are neighbors in the graph. The file content doesn't show how they use it.
- `tests/support/routes.ts` is also a neighbor. The file content doesn't show any interaction with it.

## Notes
- Matching uses only the warning text. The source label (`console.warn`, `DeprecationWarning`, and so on) appears only in the failure report.
- A matcher is satisfied by any seen warning that matches it. A seen warning is expected if any declared matcher matches it. So one declaration can cover several warnings.
- Console calls are still passed to the original method, so output still prints. For an `Error` argument, only its `message` is matched. Other arguments are formatted with `util.format`.
- A case that spies on the console itself sits on top of this watcher and never reaches it. Such a case controls its own expectations.
- The failure message lists each `Unexpected warning: <source>: <text>` and each `Declared warning never fired: <matcher>`, one per line.
>>>>>>> core
