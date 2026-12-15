---
source: src/modules/observability/metrics-scraper.ts
source_sha256: 78126da7d886bdf2d1257a1c9bfb80e613b70beefd72aed8ed35f489868943f3
context_sha256: 8f00945eb1837977c0c7f6a594d4ede62f18ce2e55797ab0d6c756c94a7530a3
generated_at: 2026-12-14T13:13:45.424035+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/metrics-scraper.ts

## Purpose
Express middleware that guards the Prometheus scrape endpoint (`GET /observability/metrics`) with a static bearer credential. Prometheus cannot hold a session, so the session/permission check (`read:ObservabilitySnapshot`) used by the module's other routes doesn't apply to it. The file sits beside the route it guards. It is not rate limiting, and it stays off the module's barrel because it is wiring, not published language.

## Key elements
- `isMetricsScraper(request, response, next)` is the only export. It does the following:
  - Reads the expected token from `observabilityConfig().NODE_METRICS_TOKEN`.
  - **Token unset:** logs a warning and responds `503` with no body details (`rejectResponse(response, 503, [])`). Every request is refused (deny by default).
  - **Token set:** requires an `Authorization: Bearer <token>` header and strips the `Bearer ` prefix. A missing or non-Bearer header yields an empty `provided` value.
  - Compares the two values with `constantTimeEqual`. A mismatch gets `401`. A match calls `next()`.
  - **Wrong token:** if a non-empty token was provided but doesn't match, it also records a security event with action `SECURITY_METRICS_TOKEN_INVALID` (from the audit actions) and `{ route: request.path }`. A request with no token is treated as a probe and is not recorded.

## Relationships
- `src/infrastructure/security/constant-time.ts`: `constantTimeEqual` does the token comparison.
- `src/infrastructure/http/response.ts`: `rejectResponse` sends the 503 and 401 responses.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context for the security event.
- `src/infrastructure/observability/security-events.ts`: `recordSecurityEvent` records invalid-token attempts.
- `src/infrastructure/adapters/logger.ts`: the `logger` reports the unset-token misconfiguration with a warning.
- `src/modules/observability/audit.ts`: supplies `observabilityAuditActions`, including the invalid-token action.
- `src/modules/observability/config.ts`: supplies `observabilityConfig()` and its `NODE_METRICS_TOKEN`.
- `src/modules/observability/routes.ts` and `src/modules/observability/worker-routes.ts` are listed as graph neighbors. The file itself doesn't show how they use it, but it is described as guarding the module's metrics route.
- `src/modules/observability/tests/unit/metrics-scraper.test.ts` is the unit test for this middleware.

## Notes
- The `Bearer ` scheme is required, not optional. A bare token in the header is deliberately not accepted.
- `constantTimeEqual` is used instead of `===` to avoid leaking the token's prefix through timing.
- The unset-token warning is wrapped in `// Stryker disable all` / `restore all`, so mutation testing skips it.
- Rationale is documented in `docs/modules/observability.md#why-the-metrics-endpoint-has-its-own-credential`.
