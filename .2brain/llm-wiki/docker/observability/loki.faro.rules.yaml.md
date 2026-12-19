---
source: docker/observability/loki.faro.rules.yaml
source_sha256: 1e16e46a1c95b26824c6f3b27f2b3f0e1b49418d71eb3d0f40229fe203567faa
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:27:58.305537+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/loki.faro.rules.yaml

## Purpose
Loki ruler alert rules for Core Web Vitals (LCP, INP, CLS). They run on the measurement log lines that `alloy-faro` stores (compose profile `faro`). Loki's ruler evaluates them and sends firing alerts to the Alertmanager that the Loki config names. With no browser traffic there are no lines, so no alerts fire. The thresholds are meant to be tuned per site.

## Key elements
All three alerts sit in the rule group `web-vitals`. Each alert has `for: 15m` and `severity: warning`.

- **`FrontendLcpSlow`** fires when p75 Largest Contentful Paint is over 4000 (4 s).
- **`FrontendInpSlow`** fires when p75 Interaction to Next Paint is over 500 (ms).
- **`FrontendClsHigh`** fires when p75 Cumulative Layout Shift is over 0.25.

All three share one query shape:
- The selector is `{service="frontend", kind="measurement"}`, followed by `logfmt` parsing and `__error__=""`.
- The value comes from `quantile_over_time(0.75, ... unwrap <field> [30m]) by (service)`.
- The `and` clause requires more than 20 lines in the window, counted by `count_over_time` filtered to lines where the field is non-empty. This stops the alert firing on too few visitors.

## Relationships
- The dependency graph lists no neighbors.
- It reads logs that `alloy-faro` stores, using the `service="frontend"` and `kind="measurement"` labels.
- Per its header comments, it relies on Loki's ruler and an Alertmanager configured elsewhere. This file does not configure either.

## Notes
- The thresholds are Google's "poor" boundaries. p75 is the percentile Google uses to assess a page.
- `__error__=""` drops lines that lack the field instead of failing the query. This matters because the SDK may send each vital in a separate line.
- The units are fixed by the thresholds: LCP is in ms, INP is in ms, and CLS has no unit. This assumes the logged values use those units.
- The 20-line floor is hard-coded in each rule, so changing it means editing all three.
- The selector hard-codes `service="frontend"`. A differently named service will not be matched.
