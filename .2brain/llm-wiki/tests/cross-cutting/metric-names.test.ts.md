---
source: tests/cross-cutting/metric-names.test.ts
source_sha256: 80beeb549ae85b3d315c8358136a9fd8eaa8b6ac33ffebece131de743d651a9e
context_sha256: 24888ac307691d95925406895b224874729749803f41988902ceb3dd1f7d6fa5
generated_at: 2026-12-15T06:38:04.689145+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/metric-names.test.ts

## Purpose
A cross-cutting test that guards metric names, which three places must agree on but only one (the `metrics.ts` declarations) is type-checked. The observability overview controller reads some names by string, and Prometheus, Grafana and alerts live outside the repo. A rename would otherwise compile and pass unit tests, then leave the dashboard flat, because `getSingleMetric` returns `undefined`, which looks the same as a deleted module. The test reads source text instead of importing modules, which would boot Mongoose and collect `products_low_stock_total`, a metric that aggregates a collection.

## Key elements
- `OVERVIEW_CONTROLLER`: path to `src/modules/observability/controllers/get-observability-metrics-overview.ts`, built from `MODULES_ROOT`.
- `withoutComments(source)`: strips block and line comments so a note between `new Counter({` and `name:` doesn't hide a declaration. `src/modules/account/metrics.ts` has such a note.
- `metricFiles()`: discovers every `<module>/metrics.ts` under `MODULES_ROOT` rather than using a fixed list.
- `Declaration`: a `{ module, name }` pair.
- `declarations()`: regex-extracts `new Counter|Gauge|Histogram|Summary({ name: '...'` from each module's `metrics.ts`. It also adds the names in `infrastructureMetricData` (from `metrics.generated`), attributed to module `infrastructure`.
- `namesReadByLiteral()`: extracts the `readCounter('...')` string literals from the controller.
- Test cases in `describe('metric names')`:
  - **Canary:** asserts at least 3 metric files, 12 declarations and 3 literal reads, so the sweeps below can't pass on an empty list.
  - **Resolves every name:** every name the controller reads must be declared by some module.
  - **Registers every metric:** per `metrics.ts`, the count of metric constructors must equal the count of `registers: [metricsRegistry]`. This is what makes reading text sound.

## Relationships
- `tests/support/paths.ts`: supplies `MODULES_ROOT` (imported as `@tests/paths`), which anchors all file discovery and the controller path.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is listed as a graph neighbor, but this file shows no direct interaction with it.

## Notes
- The test deliberately doesn't assert one owner per name, because `prom-client` throws on a duplicate. It doesn't assert style (snake_case, `_total`, `help`) either, because reviewers catch those and a breach is only cosmetic.
- The regexes depend on call shape: `name:` must be the first field in the constructor, and the controller must use `readCounter('literal')`. A change to either shape makes the canary fail.
- Names built inline or by constant in the controller would not be caught.
