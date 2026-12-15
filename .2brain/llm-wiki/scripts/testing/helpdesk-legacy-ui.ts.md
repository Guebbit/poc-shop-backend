---
source: scripts/testing/helpdesk-legacy-ui.ts
source_sha256: 1fcb595a2ea0a6ffd4697f2a1c2893a916baad17f06f01e7102d755ff0d2196b
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:32:54.057006+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/helpdesk-legacy-ui.ts

## Purpose
The browser check of the helpdesk drill. It signs in to Zammad's own staff screen through the edge proxy using a real headless Chromium and records every request the browser sends. The edge proxy answers 403 to any `Authorization` header, because such a header would skip Zammad's two-factor sign-in. This script verifies that the staff screen never sends one. Per its header comment, it is run by `docker/helpdesk-drill.sh` and documented in `docs/operate/zammad.md#the-drill`.

## Key elements
- `SETTLE_MS` (6000): how long to keep recording after sign-in, to capture the data and websocket traffic that follows.
- `RecordedRequest`: a request reduced to its `url` and lowercased `headerNames`.
- `RequestEvent`, `HandshakeEvent`, `ExtraInfoEvent`: minimal types for the Chrome DevTools Protocol (CDP) network events used.
- `requireEnvironment(name)`: returns an environment variable's value, or throws if it is unset or empty.
- `signInAndRecord(base, username, password, executablePath)`:
  - Launches Chromium through `puppeteer-core`, headless, with `--no-sandbox` and `--disable-dev-shm-usage` and a 120 s launch timeout.
  - Opens a CDP session and records `Network.requestWillBeSent`, `Network.requestWillBeSentExtraInfo` (headers actually on the wire) and `Network.webSocketWillSendHandshakeRequest`.
  - Loads `<base>/#login`, fills the username and password fields and submits the form.
  - Requires the `POST /api/v1/signin` response to be 201.
  - Waits until the hash leaves `#login`, then waits `SETTLE_MS`.
  - Always closes the browser and returns the recorded requests.
- `main()`: the entry point. It reads the base URL from `argv[2]` and the `DRILL_USERNAME`, `DRILL_PASSWORD` and `CHROMIUM_PATH` environment variables. It fails if no `/api/v1/` request was recorded. It also fails if any recorded request has an `authorization` header, and the error lists the offending URLs. On success it logs counts of total and API requests.

## Relationships
No graph neighbors; the file is self-contained. Its only imports are the external packages `puppeteer-core` and `node:timers/promises`.

## Notes
- Exit code is 0 only if the sign-in returned 201 and no recorded request had an `Authorization` header. Any error is printed and exits 1.
- CDP events are used instead of `page.on('request')` because the latter misses the websocket handshake and the headers Chromium adds itself.
- The check requires at least one API request, so a run that observed nothing cannot pass.
- `waitForNetworkIdle` is deliberately not used for the post-sign-in wait. The screen keeps reconnecting its websocket, so the network is never idle.
- The `waitForFunction` condition is a string because it runs in the browser context, which this file's types do not describe.
- The page navigation and selector timeouts are generous (60–120 s) for CI runners that already host the whole Zammad stack.
- The page selectors are `input[name="username"]`, `input[name="password"]` and `form button[type="submit"]`.
