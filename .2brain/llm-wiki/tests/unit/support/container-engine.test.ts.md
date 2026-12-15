---
source: tests/unit/support/container-engine.test.ts
source_sha256: cc797f14381992c52a69520908a5c66886634f42e0f2ce2b1c33865548d8847e
context_sha256: efb65060ffb6f441fc0426697e201c3820b42dc99c5aac0a40da0278f5a5d5bc
generated_at: 2026-12-14T16:52:30.797533+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/container-engine.test.ts

## Purpose
Unit tests for the test-support helpers that decide which leftover test containers are orphans (the "reaper's decision") and whether a process is still alive. They guard the logic that cleans up containers left by dead test runs without killing live ones.

## Key elements
- `describe('orphanedContainerIds')` covers three behaviors:
  - Given rows of the form `<id> <comma-separated labels>`, only containers whose `owner-pid` label refers to a dead process are returned. The label order within a row doesn't matter.
  - The owner pid is read using the exported `OWNER_LABEL` name, the label the starter writes.
  - Rows with no usable owner pid are ignored. Examples are a bare id, a row without the owner label, and `owner-pid=0`.
- `describe('isProcessAlive')` covers three behaviors:
  - It returns `true` for `process.pid`.
  - It returns `false` for an unused pid (`4_206_649`).
  - It returns `true` when `process.kill` throws `EPERM`. This case is tested by mocking `process.kill` with `jest.spyOn` and restoring it in a `finally` block.

## Relationships
- Imports `OWNER_LABEL` and `orphanedContainerIds` from `@tests/container-engine`, which is `tests/support/container-engine.ts`. `orphanedContainerIds` takes the rows and an `isAlive(pid)` predicate.
- Imports `isProcessAlive` from `@tests/process-alive`, which is `tests/support/process-alive.ts`.
- The first two `orphanedContainerIds` tests pass stub predicates (`pid === 100`, `() => false`) instead of `isProcessAlive`, so the two units are tested independently.

## Notes
- An `EPERM` from `process.kill` is treated as "alive". The test comment explains that reaping a process owned by another user would kill a live run.
- The tests use real `process.pid` and an assumed-unused pid, so the "dead pid" test depends on nothing owning `4206649` on the host.
