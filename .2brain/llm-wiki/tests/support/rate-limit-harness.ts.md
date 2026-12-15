---
source: tests/support/rate-limit-harness.ts
source_sha256: a300dedab8941b32901e094a8635a78e180111bc256db9d9e170b0845f2f7ff3
context_sha256: 5cd4982acc0c8afe410d8650685c40728450034b46ae2fe1b30e954c069861cc
generated_at: 2026-12-14T16:04:07.426115+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/rate-limit-harness.ts

## Purpose
Shared test helpers for exercising a rate limiter in isolation over real HTTP. Neither the stub app in `tests/support/express.ts` (no real middleware runs) nor the fully mounted app in `tests/support/http.ts` (routing, auth and serialization irrelevant to the limiter) fits, so this file provides a minimal Express app plus a way to rebuild limiters with small budgets.

## Key elements
- `withReloadedRateLimits(modulePath, overrides, pick)` — re-imports a rate-limit module with the given environment variables set and returns whatever `pick` extracts from the fresh module instance. Uses `withEnvironmentOverrides` so the environment is restored even if the import throws, and `jest.isolateModulesAsync` so the import gets its own module registry.
- `appAnswering(status, trustProxyHop, ...limiters)` — builds an Express app with JSON body parsing and `cookieParser()`, and a single `POST /route` that runs the given limiter chain and then replies with `status` and an empty JSON body. If `trustProxyHop` is true, it sets `trust proxy` to 1 so `X-Forwarded-For` becomes `request.ip`.
- `statusOf(pending)` — awaits a supertest request and returns only its HTTP status.

## Relationships
- Imports `withEnvironmentOverrides` from `tests/support/environment.ts`.
- Used by the module integration tests listed as neighbors (account, api-keys, cart, orders, payments, tasks) and by `tests/integration/api-key-refusals.test.ts` and `tests/integration/refusal-request-id.test.ts`. They use it to build small-budget limiters and drive them over HTTP.
- `src/modules/payments/tests/unit/rate-limit-store-pair.test.ts` is also a neighbor in the graph.
- The header comment points to a module's own identity rate-limit test as the example of this kind of integration test.

## Notes
- `express-rate-limit` reads its options once, at construction. By the time a test runs, `tests/support/setup-environment.ts` has already raised every budget, so a case that needs a small budget must re-import the module from an empty registry with the overrides set.
- `jest.isolateModulesAsync` is used instead of `jest.resetModules()`. A reset would swap the registry under the test file, and mongoose would then run as two copies. A later case would then fail with "Cannot validate subdocument that does not have a parent".
- `trustProxyHop` is only needed when testing the address-block dimension. The `trust proxy` setting is described as mirroring `NODE_TRUST_PROXY_HOPS` in the real app (see `docs/understand/security-decisions.md`).
- `cookieParser()` is mounted so key generators that read a cookie work as they do in the real app.
- `statusOf` exists so the status is not read directly off the awaited request.
