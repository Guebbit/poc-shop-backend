---
source: tests/unit/infrastructure/http/middlewares/rate-limit.test.ts
source_sha256: c3e5bf8ef95011ca89d711f640a4a877f24dce13c73dacdc4a89c0ff027bb846
context_sha256: 5af8bb3612c6c13ae032511012be642f7bd25e745d5f4049658e06ba86b98d4b
generated_at: 2026-12-14T16:23:35.693439+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/rate-limit.test.ts

## Purpose
Unit tests for `src/infrastructure/http/middlewares/rate-limit.ts`, covering the budgets that no single module owns (global brake, api-key budget, upload budget). Per-module budgets are tested in each module's own rate-limits test, cross-budget relationships live in `tests/cross-cutting/rate-limit-budgets.test.ts`, and end-to-end behavior through `express-rate-limit` is left to integration tests (e.g. the tasks module's `submission-rate-limit.test.ts`).

## Key elements
- **Audit mock**: `jest.mock` of `@infrastructure/observability/audit` replaces only `recordAudit` and `recordAuditLine`. The rest, including `coreAuditActions`, stays real, so a renamed action fails the tests.
- **`rate limit defaults`**: pins the budget sizes.
  - Upload max is below half of the browsing max.
  - API-key max is above the upload max and below twice the browsing max.
- **`the global budget's skip`**: looks up `INFRASTRUCTURE_RATE_LIMITS` for `'Browsing (global)'`.
  - `GET /readyz` and `GET /livez` are skipped.
  - Other methods on those paths, and other paths, are not.
- **`addressBlockOf`**: tests the bucket derivation.
  - IPv4 goes to a `/24`, and IPv4-mapped IPv6 (dotted and hex forms) goes to the same block as the plain address.
  - IPv6 goes to a `/48`, which is coarser than `ipKeyGenerator`'s `/56`.
  - A missing IP gives `'unknown'`.
- **`identityOf`**: tests the key for credential attempts.
  - It is a 64-hex hash, not a bare sha256 of the email.
  - It is case- and whitespace-insensitive.
  - It uses `username` when `email` is absent.
  - It falls back to `anon:<address block>` for missing, non-string or blank values.
- **`refuseRateLimited`**: tests the refusal handler.
  - It increments `rateLimitRefusalsTotal` per budget namespace, audited or not.
  - With `audited: true`, it calls `recordAudit` once with `SECURITY_RATE_LIMIT_HIT`, outcome `failure`, and `{ route, method }` metadata.
  - With `audited: 'first'`, it reads `request['rateLimit:<namespace>']` (`used`, `limit`). The refusal that takes the key one past the limit is stored via `recordAudit`, and later ones only go through `recordAuditLine`. Later refusals are still counted and still answered with 429.
- **Helpers**: `requestWith`, `requestFor`, `blockOf`, `uploaderKey`, `refusalsOf` (reads the Prometheus metric by `budget` label), `capturingResponse` (response stub capturing `status`/`json`) and `routeRequest`.

## Relationships
- Tests `src/infrastructure/http/middlewares/rate-limit.ts` exports: `addressBlockOf`, `identityOf`, the default max constants, `INFRASTRUCTURE_RATE_LIMITS`, the `KEYED_BY_*` constants, `accountIdOf`, `readBodyField` and `refuseRateLimited`.
- Mocks `src/infrastructure/observability/audit.ts` (`recordAudit`, `recordAuditLine`) and reads `coreAuditActions` from it.
- Reads `rateLimitRefusalsTotal` from `src/infrastructure/observability/metrics-rate-limit.ts` to assert refusal counts.
- Imports `t` from `src/infrastructure/i18n/index.ts` and `logger` from `src/infrastructure/adapters/logger.ts`. Their use falls in the part of the file not shown here.
- Uses `asStub` from `tests/support/stub.ts` to build partial `Request`/`Response` objects.
- `src/infrastructure/i18n/context.ts` is a neighbor, but no interaction is visible in the shown portion.

## Notes
- `uploaderKey` calls `budgetNamed('Image uploads')`, which is neither imported nor defined in the shown portion.
- Metric tests use unique namespaces (`metric-test-global`, `first-test`) and compare against a "before" count, so they don't depend on a clean registry.
- `afterEach` calls `jest.restoreAllMocks()` in the audit/response describe block.
