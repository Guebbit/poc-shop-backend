---
source: tests/unit/infrastructure/http/middlewares/idempotency-retention.test.ts
source_sha256: 04a1ab3de09a37d904a82b208f33607d99abeee3f9706cedec252e8f8f818efb
context_sha256: f3d9c026eecafb39fd1d7116232ee6024aa26b0358d00b188423b4a7b67b26ce
generated_at: 2026-12-14T16:20:59.327188+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/idempotency-retention.test.ts

## Purpose
A unit test that pins the retention window of the idempotency ledger: how long a stored idempotency key is remembered. Clients retrying a request a day later rely on this window to get a replay rather than a second write, so the test guards the default TTL against accidental change.

## Key elements
- `describe('the idempotency ledger retention')`: the single test suite.
- `it('remembers a key for 24 hours by default')`: reads `idempotencyRecordModel.schema.indexes()`, finds the first index whose options define `expireAfterSeconds`, and asserts the value equals `24 * 60 * 60` (86,400 seconds).

## Relationships
- Imports `idempotencyRecordModel` from `src/infrastructure/http/middlewares/idempotency-model.ts` (via the `@infrastructure` alias) and inspects its schema's declared indexes. The test checks the model's TTL index definition directly and does not exercise any middleware behavior.

## Notes
- The test is purely schema-introspective: it needs no database connection or request handling.
- It looks up the TTL index by the presence of `expireAfterSeconds`, not by field name. If no TTL index exists, `ttl?.[1]` is `undefined` and the assertion fails.
- "By default" in the test name suggests the 24-hour value is a default, but the test does not show how or whether it can be overridden.
