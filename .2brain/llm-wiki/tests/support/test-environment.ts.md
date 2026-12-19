---
source: tests/support/test-environment.ts
generated_at: 2026-12-19T12:41:57.636423+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/test-environment.ts

## Purpose
The custom jest environment every suite runs in. It extends `jest-environment-node` and ensures a finished test file can be garbage-collected. A live callback (an interval or a performance observer) keeps the file's whole VM context alive, which retains 35–80 MB per file. Jest workers hide this by recycling themselves. Stryker forces `runInBand`, so its dry run would otherwise grow until the heap limit killed it. The environment also forwards Node `'warning'` events into the file's `process`.

## Key elements
- **`TestEnvironment`** (default export) extends `NodeEnvironment`.
  - The constructor replaces `setTimeout`, `setInterval`, `clearTimeout` and `clearInterval` on the file's global with tracking wrappers. This happens before any of the file's modules load.
  - `setup()` points the process-wide observer registry at this file's `observers` set and subscribes `forwardWarning` to the host `process`'s `'warning'` event.
  - `teardown()` unsubscribes the warning listener, then clears leftover timers and disconnects observers. It also runs `releaseStrykerCoverage`, calls `super.teardown()`, and runs `gc` when `--expose-gc` is present. The visible source is cut off partway through `teardown()`, so the exact order and details of those steps are not documented here.
- **`tracked(start, pending, oneShot)`** wraps a timer starter and records each timer in `pending`. One-shot timers remove themselves when they fire.
- **`untracking(cancel, pending)`** wraps a canceller so cleared timers leave the set. Only `Timeout` objects are tracked, so numeric and string ids are ignored.
- **`withOwnProperties`** copies the original function's own properties onto the wrapper. This keeps `util.promisify.custom` working.
- **`installObserverRegistry` / `observerRegistry`** patch `PerformanceObserver.prototype.observe` once per process. The patch records each observer into the registry's `current` set.
- **`releaseStrykerCoverage(global)`** rebuilds Stryker's `mutantCoverage` (`{static, perTest}`) so that none of its objects belong to the test file's VM context. `inThisRealm` copies any record whose prototype is not this realm's `Object.prototype`.

## Relationships
- `tests/unit/support/test-environment.test.ts` is the unit test for this module.

## Notes
- The observer registry is keyed by a `Symbol.for` symbol, so a second copy of this module loaded through jest's registry reuses the first copy's patch instead of stacking another.
- `PerformanceObserver` lives in a core module, so its prototype is shared by all files. Timer globals are per-file copies. That is why observers need a process-wide patch while timers are wrapped on the file's own global.
- `previousObservers` stores the registry's earlier slot so that an environment created inside a test file hands the slot back to that file at teardown.
- The registry holds one slot, on the assumption that a process runs one file at a time, both in band and in each jest worker.
- The Stryker coverage release applies only to Stryker's dry run with `coverageAnalysis: perTest`. Otherwise no namespace exists and the function does nothing. It reads the namespace name from `__strykerGlobalNamespace__` and defaults to `__stryker__`.
- The forced `gc` is meant for mutation runs only, which are the runs that set `--expose-gc`. A normal run pays nothing for it.
- The timer wrappers are cast with `as typeof setTimeout` and `as typeof setInterval`, because the real functions are overload sets.
- The source comments point to `docs/build/mutation-testing.md` (anchors `#one-process-per-dry-run` and `#collect-after-each-file`) for background.
