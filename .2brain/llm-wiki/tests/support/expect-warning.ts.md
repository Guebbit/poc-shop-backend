---
source: tests/support/expect-warning.ts
source_sha256: c4776dfbdfe94736761e797a70971b1324ce77341ba32d0caff6aced7fbef687
context_sha256: e9e96d6492445a1fd0b072edd89efcaab355da191b1cd4e2108575b572371503
generated_at: 2026-12-19T12:40:22.689188+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/expect-warning.ts

## Purpose
Makes an unexpected warning fail the test case that caused it, unless the case declared it with `expectWarning`. It watches `console.warn`, `console.error`, and `process` `'warning'` events (such as a DeprecationWarning or MaxListenersExceededWarning). A green run would otherwise hide all three. `jest-fail-on-console` isn't used because it has no must-fire check and can't see process warnings.

## Key elements
- `createWarningWatcher(target, emitter)` builds a watcher. The console and process are parameters so it can be tested against fakes. It returns:
  - `start()` clears the recorded and declared warnings. It wraps `console.warn` and `console.error` so each call is recorded and then passed to the original, so output still prints. It also subscribes to `'warning'` events.
  - `expect(matcher)` declares an expected warning.
  - `finish()` unsubscribes, restores the console methods, and throws one `Error` if anything went wrong. It reports each warning that no declaration matched as `Unexpected warning: <source>: <text>`. It reports each declaration that never fired as `Declared warning never fired: <matcher>`.
- `warnings` is the single shared watcher, built on the real `console` and `process`.
- `expectWarning(matcher)` is the public API for test cases. It declares that the running case warns, and the warning must fire.
- Types: `WarningMatcher` (a substring or a `RegExp`), `ConsoleTarget` (the `warn` and `error` methods), and `WarningEmitter` (the `on` and `off` methods for `'warning'`).

## Relationships
- `tests/support/setup-fail-on-warning.ts` starts and finishes the shared `warnings` watcher around every case.
- `tests/unit/support/expect-warning.test.ts` tests this module.
- `tests/unit/scripts/pairing/spec-identity.test.ts` and `tests/unit/scripts/testing/machine-budget.test.ts` are listed as graph neighbors of this file. The file content doesn't show how they relate to it.
- `tests/support/routes.ts` is also listed as a neighbor. The file content doesn't show any interaction.

## Notes
- Matchers are tested against the bare warning text only. The source (`console.warn`, `DeprecationWarning`) appears in the failure report but is not matched.
- A matcher string matches by substring. Console arguments are joined with `util.format`, except that an `Error` argument contributes only its message.
- One matching declaration covers any number of warnings. A declaration counts as fired if at least one warning matches it.
- A case that spies on the console itself sits on top of this watcher and never reaches it. Such a case keeps its own control of what it expects.
- `finish()` restores the console methods and removes the listener before it throws.
