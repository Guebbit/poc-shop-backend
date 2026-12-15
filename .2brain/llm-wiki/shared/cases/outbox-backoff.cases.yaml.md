---
source: shared/cases/outbox-backoff.cases.yaml
source_sha256: a3309ec76ddde7f812c3907979db928753b80cf11b1adefd38a402060a884b40
context_sha256: eed373c2e92829b3044356bf4ff334d0fe96adea861c42a1fbd27d589978f56f
generated_at: 2026-12-14T10:35:59.562345+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/outbox-backoff.cases.yaml

## Purpose
Table of test cases defining the expected retry delay for the outbox dispatcher. Given the number of failed dispatches, it gives the milliseconds to wait before the next attempt. The backoff is 5 s, doubling each time, capped at 1 hour, with no jitter. It is language-neutral data, so any implementation can be checked against the same expectations.

## Key elements
- `cases`: a list of entries, each with `name`, `failedAttempts` (1-based) and `delayMs` (expected result).
- Doubling: attempts 1, 2, 3 give 5000, 10000, 20000 ms.
- Last uncapped value: attempt 10 gives 2,560,000 ms.
- Cap: attempt 11 would be 5,120,000 ms and is clamped to 3,600,000 ms (1 hour). Attempt 100 also returns 3,600,000 ms.
- Overflow case: attempt 2000 gives 3,600,000 ms. The case name says the exponent overflows a float, so implementations must still return the cap.

## Relationships
The neighbor `shared/contracts/asyncapi.domain-events.yaml` is related through the dependency graph. This file contains no references to it, so no interaction is visible here. This file only specifies backoff timing.

## Notes
- `failedAttempts` is 1-based. Attempt 1 uses the base delay, not 0.
- There is no jitter, so delays are deterministic and can be compared exactly.
- The file does not say which code consumes it or which test runner loads it.
