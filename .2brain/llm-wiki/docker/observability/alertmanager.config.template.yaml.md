---
source: docker/observability/alertmanager.config.template.yaml
source_sha256: 4d374f6f20ae6e64fc089b8f74be282a541885e31c201270e8c99f17de15c0d1
context_sha256: 28c3a06d24fd3d0b4b80667efcc36914d70efd499e6a3ae756b779396a6e1407
generated_at: 2026-12-19T10:26:48.691127+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/alertmanager.config.template.yaml

## Purpose
Template for the Alertmanager configuration, rendered at container start by `alertmanager-render.sh`. Alertmanager reads no env vars, and its email `to`/`from`/`smarthost` settings have no `_file` form, so the values are filled in before the daemon starts. The same routing applies to every client. Operator docs are at `docs/operate/prometheus.md#alert-routing`.

## Key elements
- **Markers**
  - `@NAME@` is replaced by the knob's value.
  - `# BEGIN x` .. `# END x` lines are deleted when knob group `x` is empty.
  - Groups can nest, for example `ntfy` inside `webhook-configs`. Each range is deleted on its own.
  - Some values are bare `ALERT_SMTP_REQUIRE_TLS` and `ALERT_TELEGRAM_CHAT_ID` tokens, not `@…@` markers.
- **Global and route defaults**: `resolve_timeout: 5m`. Alerts are grouped by `alertname` with `group_wait` 30s, `group_interval` 5m and `repeat_interval` 12h. The default receiver is `@RECEIVER_DEFAULT@`, which is email only, or `null` when no email knobs are set.
- **Sub-routes** (in order):
  1. `Watchdog` goes to `@RECEIVER_WATCHDOG@` with `group_wait` 0s, `group_interval` 30s and `repeat_interval` 1m. It is the heartbeat, and silence on the far end means the stack is dead.
  2. `AlertmanagerNotificationsFailing` with `integration="email"` goes to `@RECEIVER_NOTIFY_FAILING@`, so a broken email channel reports through the webhook.
  3. `AlertmanagerNotificationsFailing` for any other integration goes to `@RECEIVER_DEFAULT@` (email), so a broken webhook or heartbeat doesn't fail silently.
  4. `severity="critical"` goes to `@RECEIVER_CRITICAL@`.
- **Receivers**: all five are always defined, and an emptied receiver notifies no one.
  - `null` is the sink for routes whose knob is empty.
  - `email` sends email, with optional `smtp-auth` using `auth_password_file`.
  - `critical` fans out to every channel that is on: email, the `webhook` and `ntfy` URLs, Telegram, and Pushover.
  - `webhook` posts to `webhook-url`.
  - `heartbeat` posts to `heartbeat-url`, with optional `heartbeat-auth` bearer token.
- **Pushover**: `priority` is 2 when the status is firing and 0 otherwise. It retries every 5m and expires after 1h, so resolutions don't demand an acknowledgement.
- **ntfy**: `send_resolved: false`. The render adds `?template=alertmanager&priority=urgent` to the URL, and `ntfy-auth` is an optional bearer token.
- **Inhibit rules**
  - `DependencyUnavailable` with `dependency="database"` mutes `HighErrorRate`, `HighP95Latency` and `UnhandledRejections`.
  - `DependencyUnavailable` with `dependency="queue"` mutes `QueueJobsParked` and `WebhookRetriesStalled`.
  - `ApiDown` mutes `ApiRestarting`.
  - No `equal` labels are used, since there is one app.

## Relationships
No direct dependency on the graph neighbors is visible in this file's content. `gatus.dev.config.yaml` and `loki.config.yaml` are sibling configs in the same observability directory. `github/workflows/ci.yml` is also a graph neighbor, but the template doesn't reference it. The alert names it routes (`Watchdog`, `ApiDown`, and so on) must match the alert rules that fire them.

## Notes
- Secrets are read from files under `@SECRETS_DIR@` (`smtp-password`, `webhook-url`, `ntfy-url`, `ntfy-token`, `telegram-bot-token`, `pushover-user-key`, `pushover-token`, `heartbeat-url`, `heartbeat-token`), never inlined.
- The `critical` receiver is a single receiver with one group per channel, so adding a channel means adding a group rather than a new combination.
- The `webhook` and `ntfy` groups sit in the same `webhook_configs` list. A second `webhook_configs` key would be a duplicate.
- The email block is repeated in `email` and `critical`, so edits must be made in both places.
- `AuditSinkFailing` is deliberately never an inhibit target, because a gap in the audit trail is real whatever the cause.
