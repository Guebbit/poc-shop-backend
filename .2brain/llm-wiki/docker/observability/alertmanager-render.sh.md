---
source: docker/observability/alertmanager-render.sh
source_sha256: c9ef94da9ee8e2e1bebb1694211f092308dbebacbfd76e537625acb36795a02c
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:51:55.884699+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/alertmanager-render.sh

## Purpose
A POSIX `sh` script (busybox-safe: no `envsubst`, no bash) that renders an Alertmanager config from a template using environment variables, writes secrets to separate files, and optionally `exec`s Alertmanager on the result. It exists so alert channels (email, webhook, heartbeat, ntfy, Telegram, Pushover) can be switched on or off purely by which knobs are set. Rationale is referenced as `docs/operate/prometheus.md#alert-routing`.

## Key elements
- **Usage:** `alertmanager-render.sh <template> <out-config> <secrets-dir> [alertmanager args...]`. If extra args are given, the script ends with `exec "$@"`.
- **`escape()`:** escapes a value for a `sed` replacement and a single-quoted YAML scalar (`\`, `/`, `&` for sed; `'` doubled for YAML).
- **`write_secret()`:** writes a value to `<secrets-dir>/<name>` under `umask 077`.
- **`read_secret()`:** resolves a secret into the global `$secret`. A non-empty `_FILE` variable wins over the plain variable. It drops exactly one trailing newline (LF or CRLF). An empty file counts as unset. A named file that is missing or unreadable exits 1.
- **Group switches:** `email`, `hook`, `beat`, `push_ntfy`, `push_telegram`, `push_pushover` are each enabled only when their required inputs are present.
  - Email needs `ALERT_EMAIL_TO`, a from address (defaults to `NODE_SMTP_USER`) and `NODE_SMTP_HOST`.
  - Telegram needs a bot token and a chat id.
  - Pushover needs a user key and a token.
- **Receiver selection:** sets the template placeholders `@RECEIVER_DEFAULT@` (`email` or `null`), `@RECEIVER_NOTIFY_FAILING@` (`webhook` or `null`), `@RECEIVER_WATCHDOG@` (`heartbeat` or `null`) and `@RECEIVER_CRITICAL@`. `critical` is used if any of email, webhook, ntfy, Telegram or Pushover is on.
- **ntfy URL:** appends `template=alertmanager&priority=urgent`, using `&` if the URL already has a query and `?` otherwise.
- **Template rendering:**
  - Builds a list of `sed` range deletions for disabled `# BEGIN x` / `# END x` marker blocks.
  - Strips the remaining marker lines.
  - Substitutes the `@...@` placeholders, plus the literal `chat_id: ALERT_TELEGRAM_CHAT_ID` and `require_tls: ALERT_SMTP_REQUIRE_TLS`.
  - Writes the result to `<out-config>`.

## Relationships
No graph neighbors. It is self-contained: the template, output path and secrets directory are all passed as arguments. The template is expected to carry the marker blocks and placeholders above.

## Notes
- **Secrets stay out of the config.** URLs, tokens and the SMTP password go to 0600 files in a 0700 secrets dir (`smtp-password`, `webhook-url`, `heartbeat-url`, `heartbeat-token`, `ntfy-url`, `ntfy-token`, `telegram-bot-token`, `pushover-user-key`, `pushover-token`). The config only references the directory through `@SECRETS_DIR@`. The stated reason is to keep them out of `/api/v2/status` and the command line.
- **Heartbeat URL is not a `_FILE` secret.** It is read as a plain variable but is still written to a file. The Telegram chat id is plain and is substituted into the config.
- **`_FILE` support.** Supported for the SMTP password, webhook URL, heartbeat token and the ntfy/Telegram/Pushover credentials. Production uses files and dev uses variables.
- **No silent fallback.** A named-but-unreadable secret file aborts the render rather than falling back to the plain variable. This avoids starting Alertmanager without a credential.
- **Command-substitution workaround.** `read_secret` sets a global instead of being captured via `$(...)`, because command substitution strips all trailing newlines. A sentinel `x` is also used when reading the file.
- **Intentional `eval`.** It only expands the fixed `-e` list the script builds, never a user-supplied value. The list starts with a no-op `-e 's/^//'` so that `sed` is never called without arguments.
- **Marker-block behavior.** `webhook-configs` is dropped only when both webhook and ntfy are off. `smtp-auth`, `ntfy-auth` and `heartbeat-auth` blocks are dropped when their password or token is empty.
- **TLS default.** `ALERT_SMTP_REQUIRE_TLS` defaults to `true`; a plain-SMTP sink such as mailpit needs `false`. `NODE_SMTP_PORT` defaults to 587.
- **Missing config, not an error.** If a group's inputs are missing, its channel is silently disabled (`null` receiver) rather than treated as an error.
