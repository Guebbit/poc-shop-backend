---
source: tests/unit/infrastructure/config/rate-limits-schema.test.ts
source_sha256: 8bc2097386b0f9bad67389de386eb7226b274e8c401f686e4d5f293337a48ef7
context_sha256: fe23dfda47aa8c15f67df24011b23c762c78482206a1cfbdfe73102f2a95bbbd
generated_at: 2026-12-14T16:19:21.125433+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/config/rate-limits-schema.test.ts

## Purpose
Unit tests for `rateLimitsBlockSchema`, the validation schema for the per-module YAML rate-limit block. They check the structural rules of the data (keys, allowed fields, value types). The actual budget values are pinned by each module's own budget tests, not here.

## Key elements
- `entry`: one valid budget entry (`name`, `namespace`, `environmentVariable`, `defaultMax`, `windowMs`, `bounds`, `audited`). Each test breaks one field at a time.
- `parsed(audited)`: helper that returns whether the schema accepts the entry with the given `audited` value.
- Test cases in `describe('rateLimitsBlockSchema')`:
  - Accepts an entry keyed by its namespace in camelCase (`cartMerge` for `cart-merge`).
  - Refuses an entry keyed by anything else (e.g. `merge`).
  - Refuses unknown fields (e.g. `skip: true`), because behaviour belongs in code.
  - Refuses `defaultMax` of `0`, `-1` and `1.5`, so it must be a positive integer.
  - `windowMs` accepts a number of milliseconds (`900_000`) or `'shared'`, and refuses other strings (`'hourly'`).
  - `audited` accepts `true`, `false` or `'first'`, and refuses anything else (`'sometimes'`).
  - Refuses a per-budget `onStoreError` field. Every budget counts in memory when Redis is down.

## Relationships
- Imports `rateLimitsBlockSchema` from `src/infrastructure/config/shared-rules/rate-limits.ts`, the only code under test.
- `tests/support/webhook-receiver.ts` is a graph neighbor, but this file does not use it.

## Notes
- Every test uses `safeParse(...).success` and asserts only accept or reject, never the error messages.
- The camelCase key rule is checked only with `cart-merge` and `cartMerge`.
