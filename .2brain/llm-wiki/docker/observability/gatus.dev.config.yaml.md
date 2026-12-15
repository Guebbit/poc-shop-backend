---
source: docker/observability/gatus.dev.config.yaml
source_sha256: 543710350ff5bb9017775384c7760380cfa4fba42ebbd836dcedd0cc5c4ebc3e
context_sha256: bf1b6dffb421eaff9a732e43cfad026369fbc27a0b1fd63e6ed808aaab6b4705
generated_at: 2026-12-14T09:52:37.519061+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/gatus.dev.config.yaml

## Purpose
Gatus configuration for the local dev stack. It stands in for the off-host heartbeat service that production runs on another machine, so the full alert chain (Alertmanager `Watchdog` heartbeat, then a missing-heartbeat email) can be drilled locally. It differs from production only in where it mails (mailpit) and how fast it reacts.

## Key elements
- `storage: memory`: no persistence; state is lost when the container restarts.
- `alerting.email`: sends from `gatus@example.test` to `ops@example.test` through SMTP host `mailpit:1025`. `client.insecure: true` skips the certificate check so a STARTTLS offer never blocks delivery. The default alert is enabled with `failure-threshold: 1` and `send-on-resolved: true`.
- External endpoint `alertmanager-heartbeat` (group `dev`):
  - Authenticated with token `dev-heartbeat-token`.
  - Heartbeat `interval` is `3m`; if no ping arrives within that window the endpoint is unhealthy and the email alert fires.
  - Alertmanager's `Watchdog` pings it every minute (the dev default of `ALERT_HEARTBEAT_URL`).
- Plain endpoint `alertmanager-healthy` (group `dev`): polls `http://alertmanager:9093/-/healthy` every 30s and expects `[STATUS] == 200`. It also alerts by email.

## Relationships
- `docker/observability/alertmanager.config.template.yaml`: Alertmanager is the system this file monitors. Its `Watchdog` heartbeat targets the external endpoint here, and the `alertmanager-healthy` check hits its `/-/healthy` URL.
- `compose.override.yaml`: the dev stack that runs Gatus, with the `mailpit` and `alertmanager` hostnames used here. The file does not show how the override mounts this config.

## Notes
- Drill: stop `alertmanager`. The healthy-check email arrives almost immediately, and the heartbeat email follows within about 3 minutes. Read the mail in mailpit at http://localhost:8025.
- `alertmanager-healthy` exists partly because Gatus refuses to start with no plain endpoint, and partly because it gives a second signal in the drill.
- The production example's `/livez` and TLS checks are omitted because there is nothing to watch for them locally.
- The token and addresses are dev placeholders (`example.test`) and are not meant for production.
