---
source: src/modules/observability/tests/contract/api.contract.test.ts
source_sha256: 5a4454ac8086a5145d7fff78fa3368f6d69413be7058d16f85f8bc647d45f14a
context_sha256: 773e563fd21cb0e9d4195daa24b0c87cfcaceed97d4617fa01694ac16b19ed5a
generated_at: 2026-12-14T13:15:35.533659+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/observability` module's HTTP API. Its JSON endpoints (health snapshot, metrics overview, audit page) are assembled field by field rather than through a shared serializer, so they can drift from the spec unnoticed. These tests pin their shapes and the refusal bodies (401/403). `GET /events` is an endless SSE stream, read only up to its first event here. `stream.test.ts` owns the frame contents.

## Key elements
- `setupTestDb()`: called at module level to connect the test database.
- `pollUntilAudited(bearer, query)`: polls `GET /observability/audit` through `eventually` until at least one item appears, then reads again. It is needed because the audit sink's `record()` is fire-and-forget by design (returns `void`, swallows failures), so there is nothing to await.
- `describe('GET /observability/health')`: covers the following.
  - A 200 response for an admin.
  - `dependencies.database.status` is `'ready'`, matching `connection.readyState === 1`.
  - `database`, `cache` and `queue` all use the vocabulary `ready | connecting | unavailable | disabled`, and top-level `status` is `'ok'` only if every dependency is `ready` or `disabled`, otherwise `'degraded'`.
  - `telemetry.analytics` has a string `provider` and a boolean `configured`.
  - `queues` is an empty array, because RabbitMQ is disabled in tests.
  - A seeded `leaseModel` document shows up in `jobs` with its `lastSuccessAt` (ISO string) and `lastError`.
  - Seeded `outboxEventModel` rows (1 pending, 2 dead) produce `outbox` equal to `{ pending: 1, dead: 2 }`.
- `describe('GET /observability/metrics/overview')`:
  - A 200 response for an admin.
  - A full shape is returned even when no module owns a counter. `http.totalRequests` is a number and `auth.loginSuccess` is greater than 0.
  - A nested `describe` on the module-declared totals. It uses `resolveFigures(enabledModules)` and resets figures with `setFigures` in `afterEach`.
    - `figures` lists each declared key in order, or is absent when none are declared.
    - There is no `business` block.
    - Each figure has a numeric `value`.
    - A figure whose reader rejects is answered as `{ key: 'broken.total' }` alone, and the endpoint still returns 200.
- The file is cut off in the part shown. The audit, SSE and refusal tests described in the module doc are not visible here.

## Relationships
- `@tests/http` (`api`, `authenticateAs`, `loginCompleting`), `@tests/cookies` (`setCookie`), `@tests/eventually` and `@tests/contract`: the HTTP, auth, polling and contract-checking helpers.
- `@modules/users/tests/factories`: `createAdminUser`, `createUser` and `PLAIN_PASSWORD` for creating actors.
- `@infrastructure/runtime/database` (`connection`): checked directly against the reported database status.
- `@infrastructure/persistence/lease` (`leaseModel`) and `@kernel/outbox` (`outboxEventModel`): seed real documents so the health endpoint's `jobs` and `outbox` fields are shown to read their collections.
- `@infrastructure/config/store` (`currentEnvironment`): imported.
- `@modules/audit-logs` (`auditLogService`): the audit-log service, used for the audit endpoint tests.
- `@kernel/registry` (`resolveFigures`), `src/modules.ts` (`enabledModules`) and `../../services/figures` (`setFigures`): compute the expected figures and swap in a broken figure provider, restoring the real set afterwards.

## Notes
- Assertions on health dependency states are deliberately loose. Which value cache and queue report depends on the developer's `.env`. `dependency-health.test.ts` pins the exact mapping.
- Queue contents are covered in `queue.test.ts`, where the broker is mocked.
- The seeded outbox rows have `nextAttemptAt` one hour ahead, so a running relay can't pick up the pending row.
- Several "matches the contract" tests assert only `status === 200`. The shape check itself comes from the `@tests/contract` import.
