---
source: tests/support/race.ts
source_sha256: 310ad22390a1f7ea0445e5473fbf2fbca1bf28fc32a2ae4f3f21c4b3a77947f5
context_sha256: 15c24b09f944de346751838254f97241fd49dcba6c6f67181c1ac209d3fc15b7
generated_at: 2026-12-14T16:03:51.369472+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/race.ts

## Purpose
The shared concurrency harness for integration tests. It fires N copies of a request at once and checks the outcomes, so suites can ask whether an operation still behaves correctly under contention. Mutation testing can't answer that question, because it runs one mutant against a serial suite.

## Key elements
- `RACE_SIZE`: default number of participants. It reads the `TEST_RACE_SIZE` knob through `countKnob` and defaults to 10, with a floor of 2 (a race of one contends with nothing).
- `raceN(count, build)`: builds `count` requests first, then awaits them all with `Promise.allSettled`. Building before awaiting matters because supertest only starts a request when it is awaited. It returns the settled results.
- `statuses(results)`: HTTP status of each participant, sorted ascending. A rejected participant reports as `0`.
- `countStatus(results, status)`: counts the participants that answered with exactly that status.
- `expectNoServerErrors(results)`: asserts that no participant returned a 5xx, a 429, or a `0` (no response at all). Every race should call it, whatever else it asserts.

## Relationships
- `tests/support/knobs.ts`: provides `countKnob`, which `RACE_SIZE` uses.
- The race suites import these helpers to run and assert concurrent requests:
  - `src/modules/account/tests/integration/auth-races.test.ts`
  - `src/modules/account/tests/integration/auth-storage.test.ts`
  - `src/modules/delivery/tests/integration/order-status-races.test.ts`
  - `src/modules/wishlist/tests/integration/wishlist-races.test.ts`
  - `tests/integration/concurrency/account-deletion-races.test.ts`
  - `tests/integration/concurrency/cart-races.test.ts`
  - `tests/integration/concurrency/payment-races.test.ts`

## Notes
- It uses `Promise.allSettled`, never `Promise.all`. Losing participants are the expected outcome, and `Promise.all` would discard exactly the results the tests assert on.
- `--runInBand` only serialises test files. Requests inside a single test are still genuinely concurrent, so removing the flag would make tests flaky, not more concurrent.
- The rate limiters are raised, not disabled (the header says the test setup environment sets the credential budgets to 1000). A 429 would truncate the race and let the test pass without measuring anything, so `expectNoServerErrors` rejects 429 explicitly instead of treating it as "not a success".
- The `TEST_RACE_SIZE` knob only usefully goes down, since the raised limiters leave no smaller ceiling to hit on the way up.
- The 5xx check exists because a race should be resolved by the database refusing a write, not by the process throwing. The header cites `databaseErrorInterpreter` and E11000 as an example.
