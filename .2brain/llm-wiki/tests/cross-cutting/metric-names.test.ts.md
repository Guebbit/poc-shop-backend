---
source: tests/cross-cutting/metric-names.test.ts
generated_at: 2026-12-14T15:26:17.026151+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/metric-names.test.ts

## Purpose
A cross-cutting test that guards Prometheus metric names, which are agreed in three places but type-checked in only one. A rename in a module's `metrics.ts` would compile and pass unit tests, yet the observability overview controller (which reads names by string) would report the counter as absent, and the dashboard would go flat instead of red. The test reads source text rather than importing modules, so it doesn't boot Mongoose or collect metrics that hit the database.

## Key elements
- `OVERVIEW_CONTROLLER`: path to `src/modules/observability/controllers/get-observability-metrics-overview.ts`, built from `MODULES_ROOT`.
- `withoutComments(source)`: strips block and line comments before regex matching. This stops a comment between `new Counter({` and `name:` from hiding a declaration (the `src/modules/account/metrics.ts` case).
- `metricFiles()`: discovers every `<module>/metrics.ts` under `MODULES_ROOT` rather than using a fixed list.
- `declarations()`: returns `{ module, name }` for every `new Counter|Gauge|Histogram|Summary({ name: '...' })` found in module sources. It also adds the names from `infrastructureMetricData` (imported from `@infrastructure/observability/metrics.generated`) under the module `infrastructure`.
- `namesReadByLiteral()`: extracts the names from `readCounter('...')` calls in the overview controller.
- Test cases:
  - **Canary**: expects at least 3 metric files, 12 declarations and 3 literal reads, so an empty sweep can't pass silently.
  - **Resolution**: every name the overview reads by string must be declared by some module.
  - **Registration**: in each module's `metrics.ts`, the number of metric constructors must equal the number of `registers: [metricsRegistry]` occurrences.

## Relationships
- `tests/support/paths.ts`: supplies `MODULES_ROOT` (imported as `@tests/paths`), used to locate module `metrics.ts` files and the overview controller.
- `tests/unit/scripts/mutation/ci/waves.test.ts`: no interaction is visible in this file.
- Imports `infrastructureMetricData` from the generated infrastructure metrics module, which is the only runtime import from application code.

## Notes
- Deliberately not asserted: one owner per name (`prom-client` throws on duplicates) and naming style (snake_case, `_total`, `help` text).
- Only `readCounter('...')` string literals are detected. A different call shape or an inline spelling elsewhere won't be seen, and the canary is what flags a changed shape.
- The registration check is what makes text-based reading sound. A metric on a private registry would never be exposed by `/metrics` or found by the overview, yet would still look declared.
