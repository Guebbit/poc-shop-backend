---
source: tests/support/process-alive.ts
<<<<<<< HEAD
source_sha256: 2cf19160460ec2cbf2bf50cb679d25f26a8c3c1f3c73f8f6d05701cfb372b64b
context_sha256: 5ba7006bab38be6f43f42c9c3528cec0fb44f026fc48ee8396b1e216e6c4da9f
generated_at: 2026-12-14T16:03:30.456101+00:00
=======
generated_at: 2026-12-19T06:32:37.247836+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/support/process-alive.ts

## Purpose
<<<<<<< HEAD
Provides a single helper that reports whether a process with a given pid is still running. It is deliberately free of `@` path aliases because jest's `globalSetup` imports it, and that import chain cannot resolve aliases.

## Key elements
- `isProcessAlive(pid: number): boolean` — calls `process.kill(pid, 0)` (signal 0 checks existence only, nothing is sent). Returns true if the call succeeds. If it throws, returns true only when the error code is `EPERM` (process exists but belongs to another user), otherwise returns a falsy result, meaning not alive.

## Relationships
- Neighbors `tests/support/container-engine.ts` and `tests/support/global-setup.ts` sit in the same support/setup chain; the module's alias-free constraint exists for the `globalSetup` import path.
- The `pid` parameter is documented as read from outside the process: a container's owner label, or a data directory's name.
- `tests/unit/support/container-engine.test.ts` is a related test neighbor in the dependency graph.

## Notes
- Import only relative or alias-free modules here; adding `@` alias imports would break jest's `globalSetup`.
- Any error other than `EPERM` (e.g. `ESRCH`, no such process) is treated as "not alive".
- The cast to `NodeJS.ErrnoException` assumes `process.kill` only throws Node system errors that carry `code`.
=======
Provides a single helper that reports whether a process with a given pid is still running. It is deliberately alias-free (no `@` imports) because jest's `globalSetup` imports it, and that import chain cannot resolve `@` aliases.

## Key elements
- `isProcessAlive(pid: number): boolean` sends signal 0 via `process.kill(pid, 0)`, which checks existence without delivering a signal.
  - It returns `true` if the call succeeds.
  - If the call throws, it returns `true` only when the error code is `EPERM`. That code means the process exists but belongs to another user.
  - Any other thrown error makes it return `false`.
  - The pid is expected to come from outside the process: a container's owner label or a data directory's name.

## Relationships
- The neighbors are `tests/support/container-engine.ts`, `tests/support/global-setup.ts` and `tests/unit/support/container-engine.test.ts`. The file itself only documents that jest's `globalSetup` imports it, which is why it must stay alias-free. `global-setup.ts` is the likely `globalSetup` entry, but that isn't shown here.
- The pid sources named in the doc comment, a container's owner label and a data directory's name, suggest the container-engine support code as the other consumer. The file doesn't show this.
- The unit test for `container-engine` is a graph neighbor, but this file doesn't show how it relates.

## Notes
- Don't add `@`-aliased imports. The file currently has no imports at all.
- `EPERM` counts as alive, so a pid owned by another user is never treated as dead.
- The `catch` casts the error to `NodeJS.ErrnoException`. The code comment says `process.kill` only throws Node system errors, which carry `code`.
>>>>>>> core
