---
source: tests/unit/infrastructure/observability/metrics-http.test.ts
source_sha256: 88466d0f10416c2fff8aff6498ec11f079e5c61546aa74cde59b1a8d19e73d10
context_sha256: ed5c116b35df63fbc02df25139c739ee60ee56d8e0a14d5c381756964f44383f
generated_at: 2026-12-14T16:28:00.336798+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/observability/metrics-http.test.ts

## Purpose
Unit tests for the HTTP metrics helpers in `metrics-http`. They check that route labels stay low-cardinality (bounded by the routes the app declares, not by whatever paths clients request) and that request and in-flight metrics are recorded and show up in the Prometheus output.

## Key elements
- **`routed(baseUrl, path?)`**: Test helper. It builds a stub Express `Request` with `baseUrl` and, if `path` is given, `route: { path }`. This mimics a request after routing has run.
- **`describe('getRouteLabel')`**:
  - A matched route is labelled as the mounted template, e.g. `/orders` + `/:id` gives `/orders/:id`. Concrete ids never appear in labels.
  - A router root drops its trailing slash: `/orders` + `/` gives `/orders`, and `''` + `/` gives `/`.
  - Requests that matched no route all collapse to `UNMATCHED_ROUTE`. The examples are scanner-style paths such as `/wp-login.php` and `/vendor/phpunit/eval-stdin.php`.
  - A route declared as an array or a RegExp also yields `UNMATCHED_ROUTE`.
- **`describe('recordRequestMetric')`**:
  - Output contains `http_requests_total` with `method` and `route` labels.
  - Duration is recorded in seconds: `durationMs: 50` gives a `http_request_duration_seconds_sum` of `0.05`.
  - `http_request_errors_total` is incremented for a 404 with `status_code="404"`.
  - No error series is created for a 200.
- **`describe('incrementInflight / decrementInflight')`**: After one increment and one decrement, `http_requests_in_flight` appears in the metrics output.

## Relationships
- Tests `getRouteLabel`, `UNMATCHED_ROUTE`, `recordRequestMetric`, `incrementInflight` and `decrementInflight` from `src/infrastructure/observability/metrics-http.ts`.
- Reads results through `getPrometheusMetrics()` from `src/infrastructure/observability/metrics-registry.ts`. It asserts on the text output rather than on counter objects.
- Uses `asStub` (imported via the `@tests/stub` alias, which maps to `tests/support/stub.ts`) to build the partial `Request` objects.

## Notes
- The tests share the global registry and never reset it. Each test uses a distinct `route` value (`/test`, `/timed`, `/bad`, `/ok`) so their assertions don't collide.
- The "not incremented for 2xx" and duration tests look for a specific line (by metric prefix and `route`/`status_code` labels) instead of a plain `toContain`.
- The cardinality rationale is in the doc comment above `getRouteLabel`. prom-client never evicts series, so unbounded labels grow memory and slow scrapes. Scanners can send arbitrary paths, so normalizing the requested path is not enough.
