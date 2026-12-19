---
source: src/modules/returns/tests/factories.ts
source_sha256: 991af13e1915832210e4cbfd830838d3a1dfdbc5d7b9dfa3d187bdf67a12a38c
context_sha256: 30909490f00a23496c3d8aba4f3e172ce65d4f4b13215611a3d674c3904ab5e4
generated_at: 2026-12-19T12:07:50.436545+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/factories.ts

## Purpose
Test fixtures for code outside the returns module. It writes minimal return rows straight into the database, bypassing the service and validation. It suits tests that count returns by status and age and don't need lines, orders or money.

## Key elements
- `BareReturn` (interface): the fields a count reads.
  - `status`: `'requested'` or `'approved'`.
  - `reason`: a string.
  - `daysAgo`: how long ago the return was opened.
  - `proof?`: optional `true` flag that records a proof of sending.
- `insertBareReturns(rows)`: bulk-inserts the rows with `returnModel.collection.insertMany` and returns a `Promise<unknown>`. Each row gets:
  - `kind: 'return'`.
  - `status` and `reason` from the input.
  - `createdAt`, `requestedAt` and `decidedAt`, all set to `now - daysAgo * DAY_MS`.
  - `proofOfSendingAt`, set to the same timestamp only when `proof` is truthy.

## Relationships
- `src/modules/returns/model.ts`: supplies `returnModel`. The insert goes through its raw `collection`, which skips Mongoose validation and defaults.
- `src/domain-primitives/time.ts`: supplies `DAY_MS`, used to convert `daysAgo` into a timestamp.
- Consumers (inferred from the graph, not visible in this file): the integration tests `src/modules/shop-tasks/tests/integration/digest.test.ts`, `src/modules/shop-tasks/tests/integration/work-summary.test.ts` and `src/modules/tax-rules/tests/integration/country-rules.test.ts`.

## Notes
- Because the insert is raw, rows lack any fields the model would normally require or default. Use these rows only for tests that read status, reason, age or proof.
- `createdAt`, `requestedAt` and `decidedAt` are identical, so every bare return looks as if it was decided the moment it was opened, even when its status is `requested`.
- Age is computed from `Date.now()` at call time, so it is relative to when the test runs.
