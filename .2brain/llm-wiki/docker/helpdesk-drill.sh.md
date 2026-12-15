---
source: docker/helpdesk-drill.sh
source_sha256: 6f0da903596c4a4c57ad9a4b9d3d59dd6d79c1906a9f68ad370442f8a675f429
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-15T05:50:52.683337+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/helpdesk-drill.sh

## Purpose
End-to-end drill that proves the `helpdesk` profile in `compose.production.yaml` works. It brings up a Zammad stack for a throwaway client, puts a reproduction of the documented edge proxy in front of it, and checks the security and networking claims the runbook makes. It runs on Linux only, because it uses the loopback address `127.0.0.5` as the client address. Run it with `npm run helpdesk:drill`. Docs are at `docs/operate/zammad.md#the-drill`.

## Key elements
- **Config and setup:** the script runs under `set -euo pipefail` from the repo root. It reads `CONTAINER_ENGINE` (default `podman`), `HELPDESK_DRILL_PORT` (3961), `HELPDESK_DRILL_EDGE_PORT` (3962) and `CHROMIUM_PATH`. It takes the pinned Zammad image from the `x-zammad-image` anchor in `compose.production.yaml`.
- **Sourced helpers:** `docker/drill-lib.sh` supplies `drill_make_client`, `drill_overlay`, `drill_container_of` and `drill_remove_project`.
- **`step` and `die`:** print a step heading, or fail the drill with a message.
- **`cleanup` (EXIT trap):**
  - It force-removes the edge container, runs `compose down -v --remove-orphans` for both stacks, removes the client directories, and deletes the temp dir.
  - It prints `HELPDESK DRILL PASSED` only if the exit code is 0 and `PASS` is 1.
  - Setting `HELPDESK_DRILL_KEEP` skips the teardown.
- **`compose <project> ...`:** wraps `$ENGINE compose` with the client's `.env` and the files `compose.yaml`, `compose.production.yaml` and a generated labels overlay. The overlay adds `crew=boilerplate` to every container. It also injects the autowizard seed file as base64 (`ZAMMAD_AUTOWIZARD_JSON`).
- **`signed_in_address <fingerprint> [curl opts]`:**
  - It signs in as the seeded admin through the edge, handling Zammad's CSRF token.
  - It then reads `/api/v1/sessions` and prints the `user_device_remote_ip` recorded for that fingerprint.

The drill steps, in order:
1. Check that the compose file parses with and without the profile.
2. Boot `zammad-init`, `zammad-nginx`, `zammad-scheduler` and `zammad-websocket`. It waits up to about 10 minutes, then runs the auto-wizard.
3. Assert that only `zammad-nginx` publishes a port, and that it does so on `127.0.0.1`.
4. Start the edge proxy, an nginx borrowed from the Zammad image on the host network. It sets `X-Forwarded-For $remote_addr` (overwrite, not append) and returns 403 for any `Authorization` header.
5. Assert that the real client address is recorded.
6. Assert that a forged `X-Forwarded-For` does not change the recorded address.
7. Assert that token and basic-auth requests get 403.
8. Run a real Chromium check through a TypeScript script (via `npx tsx`). It confirms that Zammad's own UI sends no `Authorization` header.
9. Assert that `geo_ip_backend` is empty, read from `/api/v1/settings`.
10. Create a second client stack without the profile and check that the two stacks' networks don't clash. The visible part checks that both have a `helpdesk` network. The rest of this step is not shown here.

## Relationships
This file has no graph neighbors. It is a standalone entry point, run through `npm run helpdesk:drill`. It depends on other files only by path: it sources a shell helper library, reads the compose files, passes a seed file to Zammad, and runs a browser-check script.

## Notes
- Per-client directories and secrets live under `clients/` (gitignored). They are removed on exit unless `HELPDESK_DRILL_KEEP` is set.
- The script aborts if ports 3961 or 3962 already answer.
- A missing Chromium is a failure, not a skip. Set `CHROMIUM_PATH` to fix it.
- The 403 on `Authorization` is only safe because the browser check shows Zammad's staff UI never sends that header. A token would otherwise bypass Zammad's 2FA.
- The app image used for compose is `DRILL_APP_IMAGE`, defaulting to the Zammad image. No `app` container is started in the main stack.
- The `geo_ip_backend` check reuses the admin session cookie jar and CSRF header from the earlier "real" sign-in. Reordering the steps would break it.
