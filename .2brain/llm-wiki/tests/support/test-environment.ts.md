---
source: tests/support/test-environment.ts
generated_at: 2026-12-14T16:07:40.824941+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/test-environment.ts

## Purpose
The custom jest environment used by every suite. It extends `jest-environment-node` so a finished test file can be freed: timers and performance observers it left running are cleared, Stryker's coverage records are moved out of the file's VM context, and, when `--expose-gc` is set, the garbage is collected before the next file starts. Without this, live callbacks keep each file's whole VM context alive (35–80 MB per file). That is harmless in jest workers, which are recycled, but it exhausted the heap in Stryker's single-process (`runInBand`) dry run.

It also forwards Node's `'warning'` events into the file's `process`, which is a copy with no listeners of its own.

## Key elements
- **`TestEnvironment`** (default export) extends `NodeEnvironment`.
  - The constructor wraps the file's `setTimeout`, `setInterval`, `clearTimeout` and `clearInterval` so still-waiting timers are tracked in a `pending` set.
  - `setup()` points the process-wide observer registry at this file's `observers` set and starts forwarding `'warning'` events.
  - `teardown()` stops the warning forwarding and clears pending timers. Beyond what is visible here, its docs say it also disconnects observers, moves Stryker's records out of the file, lets `jest-environment-node` release the context, and runs `gc` if available.
- **`tracked(start, pending, oneShot)`** wraps a timer starter and records each timer. One-shot timers leave the set when they fire.
- **`untracking(cancel, pending)`** wraps a canceller and removes `Timeout` objects from the set. Numeric or string ids are never in the set.
- **`installObserverRegistry()`** patches `PerformanceObserver.prototype.observe` once per process so each observer is recorded into `registry.current`. The registry is stored under a `Symbol.for` key (`'tests/support/test-environment#observers'`), so a second copy of the module reuses the first patch.
- **`withOwnProperties(wrapper, original)`** copies the original's own properties onto the wrapper. This keeps `util.promisify.custom`, so `promisify(setTimeout)` still resolves to Node's promise version.
- **`releaseStrykerCoverage(global)`** rebuilds Stryker's `mutantCoverage` (`{ static, perTest }`) from objects created in this module's realm. Objects created inside the file's VM context would otherwise keep it alive (~420 MB). `inThisRealm` copies a record only when its prototype is not this realm's `Object.prototype`.
- **`isRegistry`, `isRecord`** are type guards.

## Relationships
- `tests/unit/support/test-environment.test.ts` is the unit test for this module. The registry's `Symbol.for` key exists so that a test importing this module through jest's registry finds the first copy's patch rather than stacking a second one.

## Notes
- The observer patch only records. Disconnecting happens in `teardown`.
- Because the registry has one slot, `setup()` saves the previous `current` set in `previousObservers` so that an environment built inside a test file can hand the slot back to that file.
- `releaseStrykerCoverage` does nothing when there is no Stryker namespace. That means everywhere except Stryker's dry run with `coverageAnalysis: perTest`. The namespace name comes from the `__strykerGlobalNamespace__` global, defaulting to `__stryker__`.
- Timer wrappers need a cast on each assignment, because `typeof setTimeout` is an overload set.
- The forced `gc` is only available when `--expose-gc` is passed, which only the mutation runs do, so normal runs pay no cost.
- The module's docs point to `docs/build/mutation-testing.md` (sections "one-process-per-dry-run" and "collect-after-each-file") for background on the mutation-testing memory problem.
