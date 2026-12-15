---
source: tests/unit/infrastructure/observability/metric-config.test.ts
source_sha256: cb1f52efd0fd82841f83fcd15e5c7dabc5858361eb964e7ba90cf9c2e9c1bef0
context_sha256: bf2cbd8e5ac1ad6c67964144e570242348ece5196738518073256641534d4e93
generated_at: 2026-12-14T16:27:46.439000+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/observability/metric-config.test.ts

## Purpose
Unit tests for the helpers in `src/infrastructure/observability/metric-config.ts`. They check that plain metric data (possibly declared `as const` with readonly arrays) is converted into prom-client constructor options without sharing its readonly arrays and without leaking fields prom-client does not know.

## Key elements
- **Counter test**: `counterConfig` on data with `name`, `kind: 'counter'`, `help` and `labelNames` returns only `name`, `help` and `labelNames`. The `kind` field is dropped.
- **Gauge test**: `gaugeConfig` on `{ name, help }` returns just `{ name, help }`. No `labelNames` key is added when the gauge has no labels.
- **Histogram test**: `histogramConfig` returns `buckets` equal to the input (`[1, 2]`) but as a different array instance (`not.toBe`), so the caller gets its own mutable copy of the readonly input.

## Relationships
- Imports `counterConfig`, `gaugeConfig` and `histogramConfig` from `src/infrastructure/observability/metric-config.ts`, the only module under test. The file has no other dependencies and does not use prom-client directly.

## Notes
- Assertions use `toEqual`, which treats a key set to `undefined` as equal to a missing key. The "leaves labelNames out" test therefore does not strictly prove the key is absent.
- The counter test passes `kind` in the input to show it is stripped. The gauge and histogram tests do not exercise this.
