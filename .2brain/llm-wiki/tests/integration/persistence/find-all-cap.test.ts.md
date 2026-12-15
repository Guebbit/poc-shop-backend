---
source: tests/integration/persistence/find-all-cap.test.ts
source_sha256: 171963c1a8891f3a49cb881d642aa0b8c319673a2f58bd3ce4d2dbc53f3adc2e
context_sha256: 5f9446feb706710f0cac331be2cac5c1276721901b63944e6356be8e291a79cb
generated_at: 2026-12-14T15:46:02.238433+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/persistence/find-all-cap.test.ts

## Purpose
Integration test that verifies the repository factory's backstop against unbounded collection scans: `findAll` with no `limit` returns at most 1000 rows. It uses a scratch Mongoose model so the behavior is attributed to the `createRepository` factory itself rather than to any particular module. The header links to `docs/understand/defences/denial-of-service.md#volume`.

## Key elements
- `Probe` — minimal document interface with one numeric field `n` (row ordinal).
- `probeModel` — throwaway Mongoose model `FindAllCapProbe` with schema `{ n: Number }`.
- `probes` — repository built via `createRepository<Probe, Wire<Probe>>(probeModel, { transform: identity, searchable: {} })`.
- `describe('findAll without a limit')`:
  - Inserts 1001 rows and expects `findAll()` to return exactly 1000 (catches an off-by-one cap).
  - Expects `findAll({}, { limit: 1001 })` to return all 1001, so an explicit caller limit overrides the ceiling.
- `describe('findByIds')`:
  - Passes 1001 ids and expects all 1001 back, so `findByIds` isn't subject to the `findAll` default cap.
  - Expects a malformed id (`'not-an-id'`) to make the call reject (`rejects.toThrow()`), rather than throwing synchronously out of the call.

## Relationships
- `src/infrastructure/persistence/create-repository.ts` — the unit under test; supplies `createRepository` and the `Wire` type.
- `tests/support/setup-test-db.ts` — `setupTestDb()` is called at module top level to provide the test database. The test imports it via the `@tests/setup-test-db` alias.

## Notes
- Paging is meant to go through `search`; `findAll`'s cap only protects callers that forgot to page.
- Each test inserts its own 1001 rows and relies on `setupTestDb` for isolation between tests. That setup isn't visible in this file.
- The model name `FindAllCapProbe` is registered globally with Mongoose, so it must stay unique.
