---
source: src/modules/observability/tests/unit/metrics-overview.support.ts
source_sha256: d5be3ecb79f6f29d20ea3b52ed747d154ea2f2ef4f63ecb7a20003ba4c3bd08d
context_sha256: f3f75b297e52377ee6d89d5c108713aeeec0fdef8ac2d2d504d47dcc2765937b
generated_at: 2026-12-14T13:16:20.430022+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/tests/unit/metrics-overview.support.ts

## Purpose
Shared helpers for the metrics-overview unit suite. They look up registered metrics by name and run the overview controller. They also capture the payload the controller passes to `successResponse`.

## Key elements
- `Overview` (interface): the subset of the controller payload the suite asserts on.
  - `auth` has `loginSuccess`, `loginFailure` and `signupSuccess`.
  - `database` has `queriesTotal` and `errorsTotal`.
- `counter(name)`: resolves a metric with `metricsRegistry.getSingleMetric(name)`, the same name-based lookup the controller uses. It returns the metric cast through `asStub` to an object with an `inc` method that takes optional labels or a value, plus an optional value.
- `histogram(name)`: the same lookup, cast to an object with `observe(labels, value)`.
- `runOverview()`:
  - Calls `getObservabilityMetricsOverview` with empty stubbed arguments.
  - Reads the last call recorded on the mocked `successResponse`.
  - Returns that call's second argument as an `Overview`.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: supplies `metricsRegistry`, which `counter` and `histogram` query.
- `src/modules/observability/controllers/get-observability-metrics-overview.ts`: the controller `runOverview` invokes.
- `src/infrastructure/http/response.ts`: supplies `successResponse`. `runOverview` reads its recorded calls as a Jest mock, so it must be mocked.
- `tests/support/stub.ts`: supplies `asStub`, which is used for the loose typing of metrics and the empty controller arguments.
- `src/modules/observability/tests/unit/metrics-overview.test.ts`: the suite that imports these helpers. Per the module doc, it mocks `@infrastructure/http/response` itself.

## Notes
- The `jest.mock` of the response module is not in this file. `jest.mock` is per test file and hoists there, so the importing suite has to set it up.
- `counter` and `histogram` are loosely typed on purpose. Narrowing the registry's `Metric` union back to `Counter` would assert the very thing the lookup is meant to leave open.
- `runOverview` reads the most recent `successResponse` call (`calls.at(-1)`). If nothing has been called, the result is `undefined` at runtime despite the `Overview` return type.
