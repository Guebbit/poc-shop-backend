---
source: docker/observability/alertmanager-routes-test.sh
<<<<<<< HEAD
source_sha256: 433198e299ae455ef69daec2fc91194e1290508f1fd25eaeabaf1664299ed9e1
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:52:11.830809+00:00
=======
generated_at: 2026-12-19T05:58:22.494620+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# docker/observability/alertmanager-routes-test.sh

## Purpose
<<<<<<< HEAD

A POSIX shell test script that checks Alertmanager's alert routing and inhibit rules. It renders a config template for many combinations of environment "knobs" (email, webhook, ntfy, Telegram, Pushover, heartbeat, `*_FILE` secret variants), validates each result with `amtool check-config`, and asserts which receiver each alert is routed to. It then starts a real `alertmanager` daemon to see what the inhibit rules hold back. It runs inside the `prom/alertmanager` image, which carries `amtool` and busybox. The invocation is given in the header comment: a `docker run --rm --entrypoint sh` command that mounts the observability directory read-only and runs this script from the mount.

## Key elements

- `render`: runs the sibling render script under `env -i` with only the `NAME=value` arguments passed. The inputs are the config template, an output config file in a temporary work directory, and a secrets directory in that work directory. It then runs `amtool check-config` on the result.
- `expect <receiver> <label=value>...`: wraps `amtool config routes test --verify.receivers=...`. On a mismatch it prints `FAIL: ...` to stderr and exits 1.
- `has` / `lacks`: fixed-string `grep -qF` assertions on the rendered config.
- Scenario blocks, each introduced by an `echo` heading:
  - all knobs set
  - email only
  - webhook only
  - every knob empty
  - ntfy only, including its URL query handling (`?` vs `&`) and the bearer token
  - Telegram, which needs both token and chat id
  - Pushover, which needs both user key and token (urgent priority while firing, ordinary on resolution)
  - every channel on
  - `*_FILE` secrets for ntfy, Telegram, SMTP password, webhook and heartbeat
  - empty secret files
  - a missing secret file
  - trailing-newline handling
  - special characters (`/`, `&`, `'`) in values
- Inhibit-rules section: renders an email-only config and starts `alertmanager` in the background on `127.0.0.1:19093`, with its log in the work directory. It sets a `trap` to kill the daemon (the visible portion cuts off mid-trap).

## Relationships

- No graph neighbors are listed. The script is self-contained apart from the sibling render script and config template it invokes, plus `amtool` and `alertmanager` from the Alertmanager image.

## Notes

- `set -eu` is in effect and the work dir comes from `mktemp -d`. Any failed assertion aborts the script immediately.
- Receiver names asserted include `heartbeat`, `webhook`, `email`, `critical` and `null`. `null` means the alert goes nowhere because the channel is not configured.
- Several checks assert on rendered output:
  - Secrets must be written to files under the work directory's `secrets` folder and referenced via `*_file` keys, never inlined in the config (for example `lacks '123:dummy'` and `lacks 'from-file'`).
  - Push secret files must have mode 600.
  - Only one trailing newline is stripped from a secret file.
  - A named `*_FILE` that does not exist must fail the render, naming the file. The plain variable must not stand in for it.
  - Multiple webhook items must sit under one `webhook_configs` key, because a duplicate key is refused by the daemon.
- `amtool` has no static test for inhibit rules, which is why a real daemon is started.
=======
A POSIX shell test script that checks Alertmanager routing and configuration rendering. For each combination of notification "knobs" (environment variables), it renders the config template, validates it with `amtool check-config`, and asserts which receiver each alert is routed to with `amtool config routes test`. It also inspects the rendered YAML and secret files, and starts a real Alertmanager daemon to check inhibit rules. It is meant to run inside the `prom/alertmanager` image, which provides `amtool`, `alertmanager` and busybox.

## Key elements
- `render NAME=value...`: runs the sibling render script with a clean environment (`env -i`) containing only the given variables. The output goes to a rendered config in a temporary work directory, with secrets in a `secrets` subdirectory there. It then runs `amtool check-config` on the result.
- `expect <receiver> <label=value>...`: asserts via `amtool config routes test --verify.receivers` that an alert with those labels routes to the receiver. It exits 1 with a `FAIL` message if not.
- `has` / `lacks <text>`: fixed-string grep assertions on the rendered config.
- Scenarios, each rendered and asserted:
  - All knobs set, email only, webhook only, and every knob empty. These check routing to the `heartbeat`, `webhook`, `email`, `critical` and `null` receivers for `Watchdog`, `AlertmanagerNotificationsFailing`, `ApiDown`, `HighErrorRate` and `BackendErrorLogs`.
  - ntfy: the template and `priority=urgent` are added to the topic URL, with `?` or `&` as appropriate. A token adds `credentials_file`, and `send_resolved` is false.
  - Telegram and Pushover: each needs both of its settings. Pushover is urgent while firing and ordinary on resolution.
  - All channels on: one `critical` receiver holds them all, warnings stay on email, and `webhook_configs` appears exactly twice.
  - `*_FILE` variants for secrets: the ntfy URL, Telegram token, SMTP password, webhook URL and heartbeat token.
  - Secret-file edge cases:
    - Secret files get mode 600.
    - Only one trailing newline is stripped.
    - An empty file counts as unset.
    - A missing named file fails the render and the error names the file. The plain variable does not stand in for it.
  - Values containing `/`, `&` and `'` survive the render.
- Inhibit-rules section: renders an email-only config and starts `alertmanager` on `127.0.0.1:19093` in the background, with a `trap` to clean up. The shown content cuts off in this section.

## Relationships
- Invokes `alertmanager-render.sh` and `alertmanager.config.template.yaml` from the same directory (resolved via `dirname "$0"`). Neither is listed as a graph neighbor, so no dependency edges are recorded for them.
- Uses `amtool` and `alertmanager` from the Alertmanager image.

## Notes
- Run it with the Alertmanager image as the header comment shows: mount `docker/observability` read-only into the container and run this script with `sh` as the entrypoint, using `prom/alertmanager:v0.35.0`.
- It uses `set -eu` and fails on the first failed assertion.
- Renders run with `env -i`, so the host environment cannot leak into a scenario.
- The comments say `amtool` cannot test inhibit rules statically, which is why the daemon is started.
- Secrets must never appear in the rendered config, for example `lacks '123:dummy'` and `lacks 'from-file'`. The config references secret files via `*_file` keys.
- The listing is truncated, so the end of the inhibit-rules section is not documented here.
>>>>>>> core
