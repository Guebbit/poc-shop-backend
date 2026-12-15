---
source: src/infrastructure/runtime/settle.ts
source_sha256: 17413996186cf62d127ee618d0d28b5c6d066f2b6068101dbca7b021e276a054
context_sha256: 899da5b3ffcffeb8c24bab5903abbe1bc2119508148a2e407417f36900dc2e82
generated_at: 2026-12-14T11:16:07.877813+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/settle.ts

## Purpose
Provides a single shutdown helper that waits for in-flight work to finish, with a time ceiling. Adapters that must not exit mid-task (queue handlers, renders) share it, so hung work can't block shutdown indefinitely.

## Key elements
- `settleWithin(pending, timeoutMs): Promise<void>`: the file's only export.
  - It takes a read-only set of promises and a timeout in milliseconds.
  - If the set is empty, it returns an already-resolved promise.
  - Otherwise it races `Promise.allSettled(pending)` against a timeout promise.
  - It resolves when everything has settled or the time is up, whichever comes first.
  - It never rejects. It also doesn't report whether the wait ended by timeout or by completion.

## Relationships
The neighbor files are listed as graph neighbors, but this file imports nothing. The comments say that adapters needing to finish in-flight work at shutdown share it: queue handlers and renders. Likely callers among the neighbors are `src/infrastructure/adapters/job-drain.ts`, `src/infrastructure/adapters/queue.ts`, and `src/modules/browser/services/pdf.ts`. The file itself does not show how any neighbor uses it.

## Notes
- The caller's live set is read once, at call time. Promises added to the set afterward are not waited on.
- The timer is `unref()`'d, so it never keeps the process alive by itself.
- The timer is cleared in `finally`, whichever side of the race wins.
- Hitting the timeout does not cancel or abort the pending work. It only stops waiting for it.
