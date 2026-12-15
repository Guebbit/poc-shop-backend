---
source: src/infrastructure/observability/analytics/umami.ts
source_sha256: 5b1ebbb3a0061829fe4d81a1d9b44dec75b456101705a411adcefaa70255fc78
context_sha256: 8669642fc28e0e8d9d7aa1504ba888269f5441e3e601a3167f838f7b46412be5
generated_at: 2026-12-14T11:08:17.488810+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/analytics/umami.ts

## Purpose
Default analytics provider that forwards server-side events to a self-hosted Umami instance. It posts the same payload the browser tracking script sends to `/api/send`, so backend steps of a funnel land in the same Umami database as frontend ones, with no server SDK.

## Key elements
- `umamiAnalyticsProvider` (exported): the `AnalyticsProvider` implementation, with `name: 'umami'`.
  - `configured()`: true only when both a host and a website id are present (the same check `capture` uses).
  - `capture(event)`: fire-and-forget `fetch` POST to `<host>/api/send` with `type: 'event'`. The payload carries `website`, optional `hostname` (port stripped), `url` (`/server/<event>`), `name`, and `data`. It is not awaited and has a 2000 ms timeout (`SEND_TIMEOUT_MS`).
  - `forget()`: no-op that resolves immediately. Umami never receives the account id.
  - `shutdown()`: no-op that resolves immediately. Nothing is buffered, and in-flight requests are deliberately not awaited.
- `readConfig()`: reads `analyticsConfig()` on every call (not cached). It uses `NODE_UMAMI_INGEST_HOST`, falling back to `NODE_UMAMI_HOST`, plus `NODE_UMAMI_WEBSITE_ID`. Trailing slashes are trimmed. It returns `undefined` if either value is missing.
- `buildEventData(event)`: spreads `event.properties`, then adds `trace_id` from `event.traceId` when present. `distinctId` is deliberately not sent.
- `stripPort(host)`: removes the port from a `Host` header, with IPv6 literal handling, because Umami rejects hostnames that carry a port.
- `SERVER_USER_AGENT`: `Mozilla/5.0 Umami/<node version>`, used when the event has no `userAgent`.

## Relationships
- `./index`: supplies the `AnalyticsEvent` and `AnalyticsProvider` types this file implements. Provider selection and memoisation happen in the registry there, which is why this file does not cache config.
- `@infrastructure/observability/config`: `analyticsConfig()` is the source of the `NODE_UMAMI_*` settings.
- `@infrastructure/adapters/logger`: used for a one-time `warn` on missing configuration, a `warn` when Umami returns a non-OK status, and a `debug` when delivery fails.

## Notes
- Umami silently drops events (while still returning `200`) when the user-agent trips its bot check, for example `node`, `curl`, or anything containing `api` or `server`. The stand-in user-agent avoids this, and the header is always sent.
- `NODE_UMAMI_INGEST_HOST` is the address the API can reach internally. `NODE_UMAMI_HOST` is the public origin the browser uses, which may not be reachable from inside the network.
- When `event.clientIp` is set, it is sent as `X-Forwarded-For` so the event is attributed to the same visitor as the browser events.
- No timestamp is sent, so Umami stamps ingest time.
- Missing configuration produces one warning for the process (module-level flag), and events are then discarded.
- Delivery failures are logged at `debug` rather than `warn`, so developers running without the Umami container don't get a warning per request.
- Non-OK responses are logged at `warn` for every event. The comment notes that a `400` means the website id doesn't exist on that instance.
- The `// Stryker disable` comments around the logger calls exclude them from mutation testing.
