---
source: docker/observability/alertmanager.config.template.yaml
source_sha256: 4d374f6f20ae6e64fc089b8f74be282a541885e31c201270e8c99f17de15c0d1
context_sha256: 6f2a25bcf02e8c09af715a5aed935d36acf67994e79d62a16f2b6d9a58df440b
generated_at: 2026-12-14T09:52:31.293649+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/alertmanager.config.template.yaml

## Purpose

Template for the Alertmanager configuration, rendered at container start by `alertmanager-render.sh`. Alertmanager reads no env vars and its email to/from/smarthost settings have no `_file` form, so the knobs are filled in before the daemon starts. The routing is the same for every client. Only the knob values and the set of enabled channels differ.

## Key elements

- **Markers**
  - `@NAME@` is replaced by the knob's value.
  - `# BEGIN x` .. `# END x` lines are deleted when knob group `x` is empty.
  - Groups can nest, for example `ntfy` inside `webhook-configs`. Each range is deleted on its own.
  - Two values are not written as `@NAME@` markers: `require_tls: ALERT_SMTP_REQUIRE_TLS` and `chat_id: ALERT_TELEGRAM_CHAT_ID`.
- **`route`**
  - Groups by `alertname`, with `group_wait` 30s, `group_interval` 5m and `repeat_interval` 12h.
  - The default receiver is `@RECEIVER_DEFAULT@`.
  - Sub-routes, in order:
    1. `Watchdog` goes to `@RECEIVER_WATCHDOG@`. It is the always-firing heartbeat, with `group_wait` 0s, `group_interval` 30s and `repeat_interval` 1m.
    2. `AlertmanagerNotificationsFailing` with `integration="email"` goes to `@RECEIVER_NOTIFY_FAILING@`, so a broken email channel is reported through the webhook.
    3. Any other `AlertmanagerNotificationsFailing` goes to `@RECEIVER_DEFAULT@` (email). This covers a broken webhook or heartbeat.
    4. `severity="critical"` goes to `@RECEIVER_CRITICAL@`.
- **`receivers`**. All are always defined, and an emptied receiver notifies no one.
  - `null` is the sink for routes whose knob is empty.
  - `email` sends through SMTP. The `smtp-auth` group adds the username and a password file.
  - `critical` combines every enabled channel:
    - email
    - `webhook_configs`, which holds the `webhook` and `ntfy` items (ntfy has `send_resolved: false` and an optional bearer token under `ntfy-auth`)
    - `telegram`
    - `pushover`
  - `webhook` posts to the webhook URL read from a file.
  - `heartbeat` posts to the heartbeat URL, with optional bearer auth under `heartbeat-auth`.
- **`inhibit_rules`**
  - `DependencyUnavailable` for the database mutes `HighErrorRate`, `HighP95Latency` and `UnhandledRejections`.
  - `DependencyUnavailable` for the queue mutes `QueueJobsParked` and `WebhookRetriesStalled`.
  - `ApiDown` mutes `ApiRestarting`.

## Relationships

I could not confirm how this file interacts with its graph neighbors from its contents.

- Alert names such as `Watchdog`, `AlertmanagerNotificationsFailing`, `DependencyUnavailable`, `HighErrorRate` and `QueueJobsParked` are matched here but must be defined by the alert rules. `loki.app.rules.yaml` may be one source, but this file does not say.
- `compose.production.yaml` likely runs the Alertmanager container and supplies the knobs and `SECRETS_DIR`.
- `gatus.dev.config.yaml` and `github/workflows/ci.yml` are related in the graph, but this file shows no direct interaction with either.

## Notes

- Secrets are read from files under `@SECRETS_DIR@`: `smtp-password`, `webhook-url`, `ntfy-url`, `ntfy-token`, `telegram-bot-token`, `pushover-user-key`, `pushover-token`, `heartbeat-url` and `heartbeat-token`.
- The email and `smtp-auth` blocks are duplicated in the `email` and `critical` receivers, so changes to one must be mirrored in the other.
- The `webhook` and `ntfy` items share one `webhook_configs` list. A second `webhook_configs` key would be a duplicate.
- ntfy relies on the built-in `alertmanager` template. The render step adds `?template=alertmanager&priority=urgent` to the URL. Resolutions are not sent through ntfy (`send_resolved: false`), because the priority is part of the URL and a resolution would buzz too.
- Pushover uses priority 2 while firing and 0 on resolve, with `retry` 5m and `expire` 1h.
- `AuditSinkFailing` is deliberately never an inhibit target. Inhibit rules need no `equal` because there is one app.
