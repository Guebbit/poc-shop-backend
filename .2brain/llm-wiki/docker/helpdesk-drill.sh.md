---
source: docker/helpdesk-drill.sh
generated_at: 2026-12-19T10:26:00.453315+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/helpdesk-drill.sh

## Purpose
An end-to-end drill that proves the `helpdesk` profile in `compose.production.yaml` works. It starts Zammad from the pinned images for a throwaway client with generated secrets. It checks the published-port layout, the edge proxy's handling of client addresses and `Authorization` headers, and that the geo lookup is off. It also checks that a second client stack without the profile can run beside it. It removes everything when it finishes, whatever the outcome. It is Linux only, because the client address is `127.0.0.5`. Run it with `npm run helpdesk:drill`. Docs are at `docs/operate/zammad.md#the-drill`.

## Key elements
- **Config and setup**:
  - `ENGINE` defaults to `podman` and can be set with `CONTAINER_ENGINE`.
  - `PROJECT` is `boilerplate-helpdesk-drill` and `OTHER` is `boilerplate-helpdesk-drill-b`.
  - `PORT` defaults to 3961 and `EDGE_PORT` to 3962. They can be set with `HELPDESK_DRILL_PORT` and `HELPDESK_DRILL_EDGE_PORT`.
  - `APP_PORT` is 3963 and is only a placeholder number for the client's `.env`.
  - `ZAMMAD_IMAGE` is read from `compose.production.yaml` with `sed`. The edge proxy reuses this image's nginx.
- `step` / `die`: print a step heading, or fail the drill with a message.
- `cleanup` (EXIT trap):
  - It removes the edge container, runs `compose ... down -v --remove-orphans` for both projects, calls `drill_remove_project`, and deletes the temp dir.
  - It prints `HELPDESK DRILL PASSED` only if the exit code is 0 and `PASS` is 1.
  - `HELPDESK_DRILL_KEEP` skips the teardown.
- `compose <project> ...`:
  - It wraps `$ENGINE compose` with the client's `.env` and `compose.yaml` plus `compose.production.yaml`.
  - It adds a generated labels override, so every container carries `crew=boilerplate`.
  - It sets `APP_IMAGE`, `ZAMMAD_PORT` and `ZAMMAD_AUTOWIZARD_JSON`. The JSON is the base64 of the drill's autowizard seed file.
- `signed_in_address <fingerprint> [curl opts]`:
  - It signs in as the seeded admin `drill-admin@example.com` through the edge, handling Zammad's CSRF token.
  - It then reads `/api/v1/sessions` and prints the `user_device_remote_ip` recorded for that fingerprint.
- **Drill steps** (in order):
  1. Check that both ports are free, then run `config -q` with and without the profile.
  2. Boot `zammad-init`, `zammad-nginx`, `zammad-scheduler` and `zammad-websocket`. Poll for up to about 10 minutes, then trigger the autowizard.
  3. Assert that exactly one container publishes a port, that it is `zammad-nginx`, and that it is on `127.0.0.1`.
  4. Start the edge nginx from a generated config on the host network. The config sets `X-Forwarded-For $remote_addr`, returns 403 on any `Authorization` header, and proxies WebSocket upgrades.
  5. Sign in from `127.0.0.5` and expect that address in the session list. Repeat with a forged `X-Forwarded-For: 203.0.113.9` and expect the same address.
  6. Expect 403 for a token header and for basic auth.
  7. Run a browser check script through `npx tsx` in a real Chromium. This checks that Zammad's own screen sends no `Authorization` header. Chromium comes from `CHROMIUM_PATH` or is found on the PATH.
  8. Read `/api/v1/settings` and expect `geo_ip_backend` to be empty (`""`).
  9. Create a second client without the profile with `up --no-start --no-deps app`. Then check the `helpdesk` networks. The visible text ends mid-check, so the rest of this step is not described here.

## Relationships
- Sources `docker/drill-lib.sh` and uses its helpers `drill_make_client`, `drill_overlay`, `drill_container_of` and `drill_remove_project`.
- Creates client directories under `clients/<project>/` with generated secrets. This path is gitignored.
- No other files are listed as graph neighbors, so there are no further tracked interactions to document here.

## Notes
- A missing Chromium is a failure, not a skip.
- Both the Zammad port and the edge port must be free at the start, or the drill aborts.
- The edge proxy borrows nginx from the Zammad image, so no second image is needed. The drill's `Authorization` 403 is only safe if the staff screen never sends that header, which the browser step checks.
- A cold image pull can take minutes.
- The geo check reuses the admin session cookie and CSRF header saved by the "real" sign-in step.
