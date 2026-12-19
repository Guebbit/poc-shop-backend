---
source: docker/observability/alertmanager-routes-test.sh
source_sha256: 433198e299ae455ef69daec2fc91194e1290508f1fd25eaeabaf1664299ed9e1
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:26:30.619618+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/alertmanager-routes-test.sh

## Purpose
A POSIX shell test script that checks the Alertmanager alert routing and inhibit rules. It renders the config template for many combinations of notification "knobs" (environment variables), validates each result with `amtool check-config`, and asserts which receiver each sample alert reaches with `amtool config routes test`. It also starts a real `alertmanager` daemon to check what the inhibit rules hold back. It is meant to run inside the `prom/alertmanager` image, which provides `amtool` and busybox. The header comment gives the invocation: mount `docker/observability` read-only at `/obs` in the container, then run the script from there with `sh` as the entrypoint.

## Key elements
- `render` runs the sibling render script with a clean environment (`env -i`) containing only the `NAME=value` arguments. It renders the config template into a temporary working directory, with secret files in a `secrets` subdirectory. It then runs `amtool check-config` on the output.
- `expect <receiver> <label=value>...` asserts that an alert with those labels routes to the given receiver. It uses `amtool config routes test --verify.receivers`, and on failure it prints `FAIL` and exits 1.
- `has` / `lacks` assert that the rendered config does or does not contain a fixed string.
- Scenarios covered (each announced with `echo`):
  - All knobs set, email only, webhook only, and every knob empty. Receivers checked are `heartbeat`, `webhook`, `email`, `critical` and `null`.
  - ntfy only. The template and `priority=urgent` are appended to the URL, with `&` if the URL already has a query. A token adds `credentials_file`, and `send_resolved: false` is set.
  - Telegram and Pushover. Each needs both of its settings, otherwise `ApiDown` routes to `null`. Pushover's priority is 2 while firing and 0 on resolution.
  - Every channel on. A single `critical` receiver holds them all, and warnings stay on email.
  - Secrets read from `*_FILE` variables: ntfy URL, Telegram token, SMTP password, webhook URL, heartbeat token.
  - Secret-file edge cases:
    - An empty file counts as unset.
    - A missing named file fails the render and the error names the file. The plain variable does not stand in for it.
    - Only one trailing newline is stripped.
    - Secret values never appear in the config.
    - Secret files get mode 600.
  - Values containing `/`, `&` and `'` survive rendering.
  - Inhibit rules. The email-only config is rendered, then a daemon is started on `127.0.0.1:19093` with clustering disabled and its output sent to a log file in the working directory. This part of the script is cut off in the source I was given.

## Relationships
- It has no dependency-graph neighbors. By reading the script, it calls a render script and reads a config template, both located in the same directory as itself.

## Notes
- It uses `set -eu` and a temp dir from `mktemp -d`. It must be run as `sh` inside the Alertmanager image, not on the host, because it needs `amtool`, `alertmanager` and busybox tools such as `stat -c`.
- The `webhook_configs:` count check expects 2 matches. The comment says that is one key in `critical` and one in `webhook`, since a duplicate key under one receiver would be refused by the daemon.
- The script sets a `trap` to kill the daemon, but the cleanup code is cut off in the source I was given.
