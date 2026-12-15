---
source: tests/support/test-environment.ts
generated_at: 2026-12-15T06:42:15.273866+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/test-environment.ts

## Purpose
The custom jest environment every suite runs in. It extends `jest-environment-node` and guarantees that a finished test file can be freed. Timers and performance observers the file left running are cleared. Stryker's shared coverage records are moved out of the file's VM context. Under `--expose-gc`, the file is garbage-collected before the next one starts. Live callbacks (e.g. `express-rate-limit`'s MemoryStore interval, prom-client's default-metrics GC observer) otherwise keep the whole VM context alive, retaining 35–80 MB per file. Jest workers hide this by recycling, but Stryker's in-band dry run grew until the heap limit killed it. It also forwards Node `'warning'` events into the file's `process`.

## Key elements
- **`TestEnvironment` (default export)** extends `NodeEnvironment`.
  - `constructor` replaces the file's `global.setTimeout`/`setInterval`/`clearTimeout`/`clearInterval` with tracking wrappers before any module loads.
  - `setup()` points the observer registry at this file's observer set and registers a `process.on('warning')` forwarder.
  - `teardown()` removes the warning listener and clears pending timers. The visible part of the file ends partway through this method. The doc comment says it also moves Stryker's records out, lets the base class release the context, and then calls `gc` when available.
- **`tracked(start, pending, oneShot)`** wraps a timer starter and records each timer in `pending`. One-shot timers are removed from the set when they fire.
- **`untracking(cancel, pending)`** wraps a canceller so cleared timers leave the set. Only `Timeout` objects are tracked, so numeric or string ids are just passed through.
- **`installObserverRegistry()` / `observerRegistry`** patch `PerformanceObserver.prototype.observe` once per process so each observer is recorded into the registry's `current` set.
- **`withOwnProperties`** copies the original function's own properties onto the wrapper. This keeps `util.promisify.custom`, so `promisify(setTimeout)` still finds Node's promise version.
- **`releaseStrykerCoverage(global)`** rebuilds Stryker's `mutantCoverage` (`static` and `perTest`) so none of its records belong to the file's VM context. `inThisRealm` copies a record only if its prototype isn't this realm's `Object.prototype`. It reads the namespace name from `__strykerGlobalNamespace__` and defaults to `__stryker__`. It does nothing when no namespace exists.
- **`isRegistry`, `isRecord`** are type guards.

## Relationships
- `tests/unit/support/test-environment.test.ts` is the unit test for this module. The registry key is shared process-wide, so a second copy of the module loaded through jest's registry in such a test reuses the first copy's patch instead of stacking another.

## Notes
- `PerformanceObserver.prototype` is shared by every file because `perf_hooks` is a core module. The timer globals are per-file copies. The registry holds one slot because a process runs one file at a time.
- `setup()` saves the previous registry slot in `previousObservers`. This is so an environment built inside a test file can hand the slot back to that file.
- The jest `process` is a copy with its own empty listener list, so host `'warning'` events have to be forwarded explicitly.
- The `gc` call only happens when `--expose-gc` is passed. Per the docs, only the mutation runs set it, so normal runs pay nothing.
- The timer wrappers use casts, because `typeof setTimeout` is an overload set while the wrappers take the widened `StartTimer` shape.
- The file's header points to `docs/build/mutation-testing.md` for the Stryker background.
