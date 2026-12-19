---
source: docker/observability/gatus.dev.config.yaml
source_sha256: 543710350ff5bb9017775384c7760380cfa4fba42ebbd836dcedd0cc5c4ebc3e
context_sha256: b31afc3693559a3717bac8f9d75088584486962cec0e53b3cc966a04d3cab5c1
generated_at: 2026-12-19T10:26:59.193357+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/gatus.dev.config.yaml

## Purpose
Gatus configuration for the local Docker stack. It stands in for the off-host heartbeat service that production runs on another machine, so the whole alert chain (Alertmanager's `Watchdog` heartbeat, then a missing-heartbeat email) can be drilled locally. It differs from the production setup only in where it mails (mailpit) and how fast it reacts. The production `/livez` and TLS checks are left out.

## Key elements
- `storage: memory`: results are kept in memory only.
- `alerting.email`: sends from `gatus@example.test` to `ops@example.test` through SMTP host `mailpit:1025`. TLS verification is skipped (`client.insecure: true`) so a STARTTLS offer never blocks delivery. The default alert is enabled with `failure-threshold: 1` and `send-on-resolved: true`.
- `external-endpoints` → `alertmanager-heartbeat` (group `dev`): a push-style endpoint authenticated with token `dev-heartbeat-token`. It is marked unhealthy if no ping arrives within `heartbeat.interval: 3m`, and it triggers the email alert.
- `endpoints` → `alertmanager-healthy` (group `dev`): polls `http://alertmanager:9093/-/healthy` every 30s and expects `[STATUS] == 200`. It triggers the email alert.

## Relationships
- `alertmanager.config.template.yaml`: Alertmanager's `Watchdog` alert pings the heartbeat endpoint every minute. The comments say the dev default of `ALERT_HEARTBEAT_URL` points at it. The template itself isn't shown, so the exact wiring is defined there.
- Gatus also polls Alertmanager's `/-/healthy` endpoint directly on the `alertmanager` host.
- Mail goes to the `mailpit` service, whose UI is at http://localhost:8025.

## Notes
- Drill: stop `alertmanager`. The `alertmanager-healthy` mail arrives almost immediately. The heartbeat mail follows within about 3 minutes.
- The plain `alertmanager-healthy` endpoint is also needed because Gatus refuses to start with no plain endpoint, so it is not only a second signal.
- The token, addresses and hostnames are dev-only placeholders. Don't reuse them in production.
- The file's comments point to `docs/operate/prometheus.md#alert-routing` and `docs/operate/gatus.md` for the production design.
