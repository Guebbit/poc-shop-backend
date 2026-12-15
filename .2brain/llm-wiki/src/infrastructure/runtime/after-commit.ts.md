---
source: src/infrastructure/runtime/after-commit.ts
source_sha256: 56e202df15f6e24430f52d92d462df5192759491e04e5c44b31f73b59069a8be
context_sha256: 52233741b75e167a08d3602df0f65e5edcaa19caab396f92bb48b7de649fe3ae
generated_at: 2026-12-14T11:14:18.472691+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/after-commit.ts

## Purpose
Provides a helper for work that runs after a write has been committed (an audit row, an image hand-off, a file removal). The write is already true, so a failure in a follow-up step must not become an error response. The failure is logged and the caller carries on.

## Key elements
- `afterCommit<T>(step, run, fallback, fields = {})` is the only export.
  - `step` is a label used in the log message.
  - `run` is the step itself. It can be sync or async (`T | Promise<T>`).
  - `fallback` is the value returned if `run` fails. It is meant to be the value the caller would otherwise have got.
  - `fields` is an optional record of ids, such as `{ userId }`, spread into the log entry so it can be found later.
  - Returns a `Promise<T>` that resolves to what `run` returned, or to `fallback`. It never rejects.

## Relationships
- Imports `logger` from `src/infrastructure/adapters/logger.ts` and uses it to log a failed step.
- `src/modules/notes/services/cover.ts`, `src/modules/products/services/crud.ts` and `src/modules/users/services/image.ts` are graph neighbors. They are the expected consumers for post-commit steps, but their code isn't shown here, so how they call it isn't verified.

## Notes
- `run` is invoked via `Promise.resolve().then(run)`, so a synchronous throw is also caught and turned into a rejection that gets handled.
- The log entry is `{ message: "Post-commit step failed: <step>.", ...fields, error }`. Because `error` is spread last, a key named `error` in `fields` would be overwritten.
- Each call handles its own failures, so one failing step doesn't stop the next.
