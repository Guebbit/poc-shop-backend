---
source: tests/support/knobs.ts
source_sha256: b5d64faa10cdc3df93bde909482428a178f4c21ba55dfe22f1143f6886e221f6
context_sha256: 1a16d7bb9dcc8cf1fe36e7dfa7050e0d8b41eb4c33550aba0f13ab183d4c65e4
generated_at: 2026-12-14T16:02:15.966569+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/knobs.ts

## Purpose
Central definition of the "depth knobs" for the generative test suites (property tests, fuzz tests, races): how many cases a property explores and how many participants a race fires. It lets a weak machine trade rigour for time and memory, or lets someone turn a knob up to hunt a specific bug. Values come from `process.env`, which `jest.config.js` has already populated from `.env` through an allowlist of these names. Nothing under `src/` reads them, so a knob changes what a suite asks, not what the code answers.

## Key elements
- `countKnob(name, fallback, minimum)`: reads an env var through `positiveInteger`. Unset or unparseable values return `fallback`. Otherwise it returns `Math.max(minimum, parsed)`, so the result is never below `minimum`.
- `FUZZ_RUNS_PER_OPERATION`: `TEST_FUZZ_RUNS`, default 12, floor 1. Requests per operation in the fuzz suite.
- `PROPERTY_RUNS`: `TEST_PROPERTY_RUNS`, default 300, floor 10. Cases per property over pure functions (cheap, CPU only).
- `PROPERTY_RUNS_WITH_DATABASE`: `TEST_PROPERTY_RUNS_DB`, default 40, floor 5. Cases per property that drives a real database.

## Relationships
- Imports `positiveInteger` from `scripts/testing/machine-budget.ts` to parse env values.
- Pure-function property tests use the knobs: `rates.property.test.ts` (delivery), `lifecycle.property.test.ts` (notes), `totals.property.test.ts` (orders), and `money.property.test.ts` (domain primitives).
- Database-backed property tests: the inventory `ledger.property.test.ts` and `multi-line-reserve.property.test.ts`, and likely `checkout-money-reconciliation.test.ts`.
- Fuzz suites `tests/fuzz/endpoints.fuzz.test.ts` and `tests/fuzz/negative.fuzz.test.ts` are neighbors. They presumably consume `FUZZ_RUNS_PER_OPERATION`.
- `tests/support/race.ts` is a neighbor. The header mentions race participant counts as knobs, but this file defines no race knob.

## Notes
- The floors exist so a suite cannot go vacuous: `numRuns: 0` or a race of one would pass silently. Garbage input falls back to the default rather than zero.
- The DB knob is separate from `PROPERTY_RUNS` on purpose. One DB case is a sequence of Mongo writes, so sizing it from the cheap knob would overspend.
- Jest workers never load `.env`. `jest.config.js` promotes the allowlisted names in the main process before workers fork (see `docs/reference/tests.md#tests-never-load-env`). A new knob must be added to that allowlist.
