---
source: docker/observability/loki.faro.rules.yaml
source_sha256: 1e16e46a1c95b26824c6f3b27f2b3f0e1b49418d71eb3d0f40229fe203567faa
context_sha256: 172f01982bd06201d6fe089e2149b70f0b282366c0b94eeeb47cac5d9953f8b1
generated_at: 2026-12-14T09:53:18.316447+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/loki.faro.rules.yaml

## Purpose
Loki ruler alert rules for Core Web Vitals (LCP, INP, CLS), computed from the measurement log lines that `alloy-faro` stores when the compose profile `faro` is enabled. Firing alerts go to the Alertmanager named in `loki.config.yaml`. With no browser traffic there are no lines and no alerts.

## Key elements
All three alerts live in one rule group, `web-vitals`. They share the same shape and differ only in the field and threshold.

- **`FrontendLcpSlow`**: p75 of `lcp` over 30m is above 4000 (4 s).
- **`FrontendInpSlow`**: p75 of `inp` over 30m is above 500 (500 ms).
- **`FrontendClsHigh`**: p75 of `cls` over 30m is above 0.25.

Common to each rule:
- The selector is `{service="frontend", kind="measurement"}`, parsed with `logfmt`.
- `__error__=""` drops lines that lack the field. The SDK may send each vital on its own line.
- The quantile expression is combined with `and` and a `count_over_time` guard. It needs more than 20 lines containing that field in the window, so low-traffic periods stay quiet.
- `for: 15m`, label `severity: warning`, and a `summary` annotation.

## Relationships
- `loki.config.yaml`: configures the Loki ruler and names the Alertmanager that receives these alerts. This file only defines the rules.
- The `alloy-faro` service (compose profile `faro`) produces the `service="frontend"`, `kind="measurement"` lines these queries read.

## Notes
- The thresholds are Google's "poor" boundaries at the p75 percentile. The file header says to tune them to your site.
- The `service="frontend"` selector is hard-coded. A different service name needs the selectors changed in all three rules.
- The 20-line minimum is hard-coded in each rule, so changing it means editing all three.
