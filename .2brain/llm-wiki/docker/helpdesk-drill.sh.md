---
source: docker/helpdesk-drill.sh
generated_at: 2026-12-14T09:51:19.850281+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/helpdesk-drill.sh

## Purpose
An end-to-end drill that proves the `helpdesk` profile in `compose.production.yaml` works. It boots Zammad from the pinned images with a throwaway, generated-secret client under `clients/` (gitignored), puts the documented edge proxy in front of it, and checks the security-relevant behaviour. Everything it creates is removed at the end. It is Linux only, because it relies on the client address `127.0.0.5` routing to loopback. Run it with `npm run helpdesk:drill`. The docs are at `docs/operate/zammad.md#the-drill`.

## Key elements
- **Configuration variables**: `CONTAINER_ENGINE` (default `podman`), `HELPDESK_DRILL_PORT` (3961), `HELPDESK_DRILL_EDGE_PORT` (3962), `DRILL_APP_IMAGE`, `HELPDESK_DRILL_KEEP`, `CHROMIUM_PATH`. `ZAMMAD_IMAGE` is parsed from the `x-zammad-image` anchor in `compose.production.yaml`.
- `step` / `die`: print a step heading, or fail the drill with a message.
- `cleanup` (EXIT trap): removes the edge container, both stacks (`down -v --remove-orphans`), the client directories (`drill_remove_project`) and the temp dir. It prints `HELPDESK DRILL PASSED` only if the exit code is 0 and `PASS` is 1. `HELPDESK_DRILL_KEEP` skips the cleanup.
- `compose`: wraps `$ENGINE compose` for one client project. It uses that client's `.env`, `compose.yaml` and `compose.production.yaml`, plus a per-project labels override so that every container carries `crew=boilerplate`. It passes an autowizard seed file as base64.
- `signed_in_address`: signs in as the seeded admin through the edge using CSRF tokens read from response headers. It then reads `/api/v1/sessions` and prints the remote IP Zammad recorded for the given device fingerprint.
- Drill steps, in order:
  1. Checks that the compose file parses with and without the profile.
  2. Boots Zammad and waits for `zammad-init` to exit 0 and the API to answer. It then confirms the autowizard ran.
  3. Checks that only `zammad-nginx` publishes a port, and on `127.0.0.1`.
  4. Starts an nginx edge proxy, borrowing the Zammad image's nginx on the host network. It sets `X-Forwarded-For $remote_addr` and returns 403 for any `Authorization` header.
  5. Checks that the session list shows the real client address `127.0.0.5`, and that a forged `X-Forwarded-For` does not change it.
  6. Checks that token and basic-auth headers get 403.
  7. Runs a Chromium-driven check script to confirm Zammad's own UI never sends `Authorization`.
  8. Checks that the `geo_ip_backend` setting is empty.
  9. Creates a second client stack without the profile (`app` created with `--no-start`) and checks that the `helpdesk` networks of both stacks exist.

## Relationships
This file has no graph neighbors. It sources a helper library (`docker/drill-lib.sh`) for `drill_make_client`, `drill_overlay`, `drill_container_of` and `drill_remove_project`, and its comments reference compose files, a seed file, a browser-check script and operator docs, but none of these are recorded as dependency-graph neighbors.

## Notes
- Both ports are probed first, and the drill fails if either is already in use.
- A missing Chromium is a failure, not a skip. Set `CHROMIUM_PATH`.
- Zammad readiness is polled for up to 10 minutes (120 × 5 s), because a cold image pull can be slow.
- The second-stack step exists to detect network clashes. Only the profile stack has the fixed-subnet `helpdesk-edge` network.
- The geo-lookup check reuses the admin session cookie jar and headers left by the "real" sign-in.
