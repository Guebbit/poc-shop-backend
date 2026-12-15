---
source: tests/unit/kernel/outbox.test.ts
source_sha256: 515f6ee9d4adeb21e1718f4406fa08f5d30dd8835f52d6bc15985b7e14294bfb
context_sha256: 5f6a239f779828ce0a40cfc524fa4c891a2d82b7db91c8473ed80a18492f2dc6
generated_at: 2026-12-14T16:33:11.754669+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/outbox.test.ts

## Purpose
Unit tests for `outboxBackoffMs`, which defines the outbox's retry schedule. The tests pin down the expected delays: doubling from 5 seconds and capped at one hour.

## Key elements
- `describe('outboxBackoffMs')`: the single test suite in the file.
- Parameterized `it.each` test: checks the delay for a given number of failures:
  - 1 failure → 5,000 ms
  - 2 → 10,000 ms
  - 3 → 20,000 ms
  - 8 → 640,000 ms
  - 10 → 2,560,000 ms
- Cap test, "never waits longer than an hour": checks that 11 failures and 500 failures both give 3,600,000 ms.

## Relationships
- Imports `outboxBackoffMs` from `@kernel/outbox` (`src/kernel/outbox.ts`), which is the only code under test. The test uses the exported function directly and has no mocks or other dependencies.

## Notes
- The expected values follow `5000 * 2^(failures - 1)`, and 11 failures is the first count where the cap applies (the uncapped value would be 5,120,000 ms).
- The tests don't cover 0 or negative failure counts, so behavior there is unspecified by this file.
- `describe` and `it` are used without imports, so the test runner must provide them as globals.
