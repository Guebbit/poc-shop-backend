---
source: tests/support/test-environment.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:42:15.273866+00:00
=======
generated_at: 2026-12-19T06:33:22.828384+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/support/test-environment.ts

## Purpose
<<<<<<< HEAD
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
=======
The jest environment every suite runs in. It extends `jest-environment-node` so that a finished test file can be garbage-collected. Live callbacks belong to the file's VM context, so each one keeps the whole context (app, models, loaded modules) alive. Examples are `express-rate-limit` MemoryStore intervals and prom-client's `collectDefaultMetrics` GC `PerformanceObserver`. That retains 35–80 MB per file. Jest workers hide the cost by recycling themselves. Stryker's in-band dry run does not, and it eventually hit the heap limit. The environment also forwards Node `'warning'` events into the file's `process`.

## Key elements
- **`TestEnvironment`** (default export) extends `NodeEnvironment`.
  - The constructor replaces the file's global `setTimeout`, `setInterval`, `clearTimeout` and `clearInterval` with tracking wrappers.
  - `setup()` points the process-wide observer registry at this file's `observers` set and registers a `'warning'` listener on the host `process`.
  - `teardown()` removes the warning listener and clears pending timers. According to its docblock, it also disconnects observers and releases Stryker coverage. It then lets the base class release the context and calls `gc` when `--expose-gc` is set. The visible source cuts off partway through this method.
- **`tracked(start, pending, oneShot)`** wraps a timer starter and records each timer in a `pending` set. One-shot timers remove themselves when they fire.
- **`untracking(cancel, pending)`** wraps a canceller so cleared timers leave the set. Only `Timeout` objects are tracked, so numeric and string ids skip the delete.
- **`withOwnProperties`** copies the original function's own properties onto the wrapper. This keeps `util.promisify.custom`, so `promisify(setTimeout)` still resolves to Node's promise version.
- **`installObserverRegistry()` / `observerRegistry`** patch `PerformanceObserver.prototype.observe` once per process so that each observer is recorded into `registry.current`.
- **`REGISTRY`** is a `Symbol.for` key on the prototype. **`isRegistry`** is its type guard.
- **`releaseStrykerCoverage(global)`** rebuilds Stryker's `mutantCoverage` (`{ static, perTest }`) so that none of its objects belong to the finished file's VM context.
  - It finds the namespace through `__strykerGlobalNamespace__`, falling back to `__stryker__`.
  - It does nothing when there is no namespace.
  - **`inThisRealm`** copies a record only if its prototype is not this realm's `Object.prototype`.
  - **`isRecord`** is a helper type guard.
- **`forwardWarning`** re-emits host `'warning'` events on `this.global.process`.
- **`previousObservers`** holds the registry slot's earlier value so that `teardown` can restore it.

## Relationships
- `tests/unit/support/test-environment.test.ts` is the unit test for this module.

## Notes
- The observer patch is process-wide because `perf_hooks` is a core module, so its prototype is shared by all test files. The timer globals are per-file. The registry has a single slot because a process runs one file at a time.
- The registry key is created with `Symbol.for`, so a second copy of this module (for example, one imported through jest's registry by a test) reuses the existing patch instead of stacking another.
- `previousObservers` is restored at teardown, so an environment constructed inside a test file hands the slot back to that file.
- The timer wrappers are cast back to `typeof setTimeout` and `typeof setInterval`. The wrappers use a widened `StartTimer` shape, while the real types are overload sets.
- The forced `gc` is only active when `--expose-gc` is passed, which only the mutation runs do. Normal runs pay nothing for it.
- Jest's `process` is a copy with its own empty listener list (`jest-util` `createProcessObject`), so it would not hear `'warning'` events without this forwarding.
- The source docblocks point to `docs/build/mutation-testing.md` (sections "one-process-per-dry-run" and "collect-after-each-file") for background on the Stryker behavior.
>>>>>>> core
