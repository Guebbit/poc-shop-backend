---
source: src/infrastructure/config/shared-rules/metrics.ts
source_sha256: 9e7f714f5f4a8c216b3b683e5a09bfa9f967236b85cb7f19f4da29182a90c53d
context_sha256: f618544957dfde5821e1c9b775cfb10e9fb92d5294521a3fb3c5e28ce31b1ede
generated_at: 2026-12-14T10:55:24.709205+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/metrics.ts

## Purpose
Defines the zod schema for `shared/rules/metrics.yaml`, which lists every infrastructure metric (name, kind, help text, labels, buckets). Dashboards and alert rules depend on these names, so they are kept as data that a twin codebase can copy. Recording and `collect()` hooks remain in code. The file uses relative imports only (the module comment points to `load.ts` for the reason).

## Key elements
- `metricsSchema` (exported): a strict object `{ metrics: Record<camelCaseKey, metric> }`. A final refinement rejects the file when two metrics share a `name` ("two metrics share a name").
- `metricDataSchema` (internal): a strict schema for one metric, so any extra key is rejected.
  - `name`: snake_case, matching `/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/`.
  - `kind`: `counter`, `gauge` or `histogram`.
  - `help`: a string of at least 15 characters.
  - `labelNames`: optional, a non-empty array of lowercase identifier strings.
  - `buckets`: optional, a non-empty array of positive numbers (upper bounds, ascending).
- `metricsBlockSchema` (internal): a record whose keys must be camelCase (`/^[a-z][A-Za-z0-9]*$/`). The key is the name of the constant in code.

## Relationships
- `src/infrastructure/config/shared-rules/registry.ts`: its relation to this file is not shown in this file's content. This file only exports `metricsSchema`.
- `tests/unit/infrastructure/config/ops-rules-schemas.test.ts`: a unit test for the ops rule schemas, which likely include this one. This file does not show what the test asserts.

## Notes
- Cross-field rules on each metric:
  - Only histograms have `buckets`, and every histogram must have them.
  - A counter's name must end in `_total`. The reverse is not enforced, so a gauge may carry that suffix.
  - A histogram whose name contains `duration` must end in `_seconds`. This is Prometheus's base-unit convention.
- Bucket ascending order is documented but not enforced by the schema. Only positivity and non-emptiness are checked.
- The refinements use zod's deprecated `message` option. Each use carries an eslint-disable comment explaining that migrating to `error` is a separate sweep.
