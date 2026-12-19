---
source: tests/support/process-alive.ts
source_sha256: 2cf19160460ec2cbf2bf50cb679d25f26a8c3c1f3c73f8f6d05701cfb372b64b
context_sha256: 5ba7006bab38be6f43f42c9c3528cec0fb44f026fc48ee8396b1e216e6c4da9f
generated_at: 2026-12-19T12:40:42.457692+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/process-alive.ts

## Purpose
Provides a single helper that reports whether a process with a given pid is still running. It is deliberately alias-free (no `@` imports) because jest's `globalSetup` imports it, and that import chain cannot resolve `@` aliases.

## Key elements
- `isProcessAlive(pid: number): boolean` sends signal 0 via `process.kill(pid, 0)`, which only checks that the process exists.
  - It returns `true` if the call succeeds.
  - If the call throws, it returns `true` only when the error code is `EPERM`. That code means the process exists but belongs to another user. Any other error returns a falsy result (the comparison against `EPERM` fails).
  - The pid is expected to come from outside the process, such as a container's owner label or a data directory's name.

## Relationships
The neighbor files are `tests/support/container-engine.ts`, `tests/support/global-setup.ts` and `tests/unit/support/container-engine.test.ts`. The file content doesn't show how any of them use this module. The module comment says jest's `globalSetup` imports it, and the pid sources it names (container owner labels, data directory names) fit the container-engine and global-setup support code.

## Notes
- Keep this file free of `@` alias imports, or the `globalSetup` import chain will break.
- The catch block casts the error to `NodeJS.ErrnoException`. This is safe because `process.kill` only throws Node system errors, which carry `code`.
