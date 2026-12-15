---
source: tests/cross-cutting/alert-rules-metrics.test.ts
source_sha256: 827aa1e2623b959984ef91401b2dff942cd3e0ae6f6bd6e9a7b15a5df41b8d9f
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T15:21:28.474333+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/alert-rules-metrics.test.ts

## Purpose
A static cross-cutting test that checks every `*_total` counter read by a Prometheus alert rule is actually registered somewhere in `src/`. An alert on a misspelled or renamed metric evaluates to an empty vector and silently never fires, so this test catches that drift. It reads files as text only; no process boots.

## Key elements
- `RuleFile` — interface for the parsed rules YAML (`groups[].rules[]` with `alert` and `expr`).
- `sourceFiles(directory)` — recursively lists `.ts` files, skipping any directory named `tests`.
- `rules` — `docker/observability/prometheus.alert-rules.yaml`, read and parsed with `yaml`.
- `registered` — a `Set` of every `name: '<metric>'` literal (regex `name:\s*'([a-z][a-z0-9_]*)'`) found in `src/**/*.ts`.
- `readByRules` — list of `{ alert, metric }` pairs, extracted by regex from each rule's `expr` for identifiers ending in `_total`.
- Test suite `alert rules and the metrics behind them`:
  - A sanity test requiring more than 10 rule reads and more than 30 registered names, so the check can't pass on empty lists.
  - A parameterised `it.each` test, one case per alert/metric pair, asserting the metric is in `registered`.

## Relationships
- `tests/support/paths.ts` — imported as `@tests/paths` for `REPO_ROOT`, the base used to locate both the rules file and `src/`.

## Notes
- Only `*_total` counters are checked. Metrics such as `up`, `http_*` and `nodejs_*` come from Prometheus or prom-client's default collectors, not from a `name:` literal in the repo, so they are ignored.
- The registration check is a regex over source text, not a real registry. Any `name: '...'` literal in `src/` counts, whether or not it is a metric.
- The `tests` directory name is skipped at every depth of the walk, not just at the top level.
