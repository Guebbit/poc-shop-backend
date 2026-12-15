---
source: src/modules/observability/tests/unit/health-identity.test.ts
source_sha256: 43ba67db8398fc24220199d26220ffb49526ca47a178a27a2d8a2a5d3a6e45f0
context_sha256: 34facff7e7305ae0b75b77a0c5abc9544ba3fa4a6c6e45d353d0723404021fec
generated_at: 2026-12-14T13:16:01.246386+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/tests/unit/health-identity.test.ts

## Purpose
Unit tests for the identity fields of the `GET /observability/health` payload: `environment` and `service`, which say which process answered. The tests exercise `buildObservabilityHealth()` and check only those two fields.

## Key elements
- **Module mocks** — `../../services/job-health` (`jobHealth`), `../../services/parked-jobs` (`queueHealth`) and `@kernel/outbox` (`outboxCounts`) are mocked to resolve empty or zero values. What they read is covered by their own suites.
- **`buildObservabilityHealth identity` suite** — four cases:
  - An unset `NODE_ENV` gives `environment: 'unset'`. The test name gives the reason: an unset value signals a deployment, not development.
  - `NODE_ENV=staging` gives `environment: 'staging'`, reported as written.
  - An unset `NODE_SERVICE_NAME` gives `service: 'api'`, which matches how logs and traces name the service.
  - `NODE_SERVICE_NAME=app-api` gives `service: 'app-api'`.

## Relationships
- Imports `buildObservabilityHealth` from `src/modules/observability/services/health.ts`, the code under test.
- Uses `setEnvironment` from `tests/support/environment.ts` (imported as `@tests/environment`) to set or unset `NODE_ENV` and `NODE_SERVICE_NAME` in each test.
- The mocks cover the health service's dependencies on job health, parked-job queue health and outbox counts. This keeps the tests focused on identity.

## Notes
- Each test uses `toMatchObject`, so the rest of the payload is not asserted.
- The `jest.mock` calls come before the imports, so the mocks are registered before the health service is loaded.
