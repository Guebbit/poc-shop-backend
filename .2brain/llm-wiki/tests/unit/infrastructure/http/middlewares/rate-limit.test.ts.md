---
source: tests/unit/infrastructure/http/middlewares/rate-limit.test.ts
source_sha256: c3e5bf8ef95011ca89d711f640a4a877f24dce13c73dacdc4a89c0ff027bb846
context_sha256: 5af8bb3612c6c13ae032511012be642f7bd25e745d5f4049658e06ba86b98d4b
generated_at: 2026-12-19T12:45:37.175226+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/rate-limit.test.ts

## Purpose
Unit tests for `src/infrastructure/http/middlewares/rate-limit.ts`, which owns the budgets no single module owns: the global brake, the api-key budget and the upload budget. Module-specific budgets are tested in each module's own rate-limits test. Relationships between a module budget and the global one live in `tests/cross-cutting/rate-limit-budgets.test.ts`. Tests that send real requests through `express-rate-limit` are integration concerns and are kept elsewhere.

## Key elements
- **`rate limit defaults`**: checks the budget ordering.
  - The upload max is less than half the browsing max.
  - The api-key max is above the upload max and below twice the browsing max.
- **`the global budget's skip`**: finds the `'Browsing (global)'` entry in `INFRASTRUCTURE_RATE_LIMITS`. It checks that `GET /readyz` and `GET /livez` are skipped, that `POST` on those paths is not, and that `GET /products` is not.
- **`addressBlockOf`**: checks IP bucketing.
  - IPv4 and IPv4-mapped addresses (dotted and hex forms) map to a `/24`.
  - IPv6 maps to a `/48`, which is coarser than the library default `/56` from `ipKeyGenerator`.
  - A missing address gives `'unknown'` and does not throw.
- **`identityOf`**: checks the key for credential attempts.
  - The key is a 64-hex digest that is not a bare sha256 of the email.
  - Email is case- and whitespace-folded, and `username` is used when `email` is absent.
  - A missing, non-string or blank email falls back to `anon:<address block>`.
- **`refuseRateLimited`**: checks the refusal handler.
  - Every refusal increments `rateLimitRefusalsTotal` for its own budget namespace only.
  - An `audited: true` budget records one failed `SECURITY_RATE_LIMIT_HIT` audit with `{ route, method }` metadata.
  - For an `audited: 'first'` budget, the refusal that takes the key one past its limit is stored with `recordAudit`. Later refusals only go through `recordAuditLine`, and are still counted and answered with 429.
- **Local helpers**:
  - `requestWith` and `requestFor` build request stubs.
  - `blockOf` wraps `addressBlockOf`.
  - `uploaderKey` calls the `'Image uploads'` budget's `keyGenerator`. It relies on a `budgetNamed` helper that is not defined in the visible portion.
  - `refusalsOf` reads the metric for one budget namespace.
  - `capturingResponse` returns a response stub with `status` and `json` mocks.
  - `routeRequest` builds a `POST /upload` request stub.

## Relationships
- **`src/infrastructure/http/middlewares/rate-limit.ts`** is the unit under test. It supplies `addressBlockOf`, `identityOf`, the `DEFAULT_*_MAX` constants, `INFRASTRUCTURE_RATE_LIMITS`, the `KEYED_BY_*` constants, `accountIdOf`, `readBodyField` and `refuseRateLimited`.
- **`src/infrastructure/observability/audit.ts`**: `recordAudit` and `recordAuditLine` are mocked. The rest of the module is kept real through `requireActual`, so the `SECURITY_RATE_LIMIT_HIT` action in `coreAuditActions` stays real and a renamed action fails the test.
- **`src/infrastructure/observability/metrics-rate-limit.ts`**: `rateLimitRefusalsTotal` is read to assert per-budget refusal counts.
- **`tests/support/stub.ts`**: `asStub` builds the partial `Request` and `Response` objects.
- **`src/infrastructure/i18n/index.ts`** (`t`) and **`src/infrastructure/adapters/logger.ts`** (`logger`) are imported in the visible portion. `src/infrastructure/i18n/context.ts` is also a neighbor. None of the three is used in the visible portion.

## Notes
- Several tests have comments recording the reason for a rule. IPv4-mapped addresses used to fall past the `/24` mask and got one bucket per address. The `identityOf` key must not be dictionary-attackable if Redis is dumped.
- Some imports, such as `KEYED_BY_*`, `accountIdOf` and `readBodyField`, are not used in the visible portion.
- `afterEach` calls `jest.restoreAllMocks()` in the `refuseRateLimited` audit block.
