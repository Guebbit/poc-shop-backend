---
source: src/app/system-routes.ts
generated_at: 2026-12-14T10:44:27.193849+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/system-routes.ts

## Purpose
Defines the system-level Express routes that serve the process itself rather than a business domain: the root ping, the liveness and readiness probes, and the security.txt disclosure route. It lives outside `src/modules` because these routes belong to no domain's business logic. `src/app/routes.ts` mounts the router at `/`.

## Key elements
- `router` — the exported Express `Router` holding all the routes below.
- `GET /` — public ping that returns `{ status: 'ok' }` with status 200 via `successResponse`. The frontend's API-down banner calls it. It is not an orchestrator probe.
- `GET /livez` — liveness probe. Returns 200 with an empty body and does no I/O. It never checks a dependency.
- `GET /readyz` — readiness probe. Returns 200 if `isServerReady()` is true, otherwise 503, with an empty body.
- `GET /.well-known/security.txt` — RFC 9116 disclosure contact route. Calls `buildSecurityTxt(securityTxtSettings())` and sends the result as `text/plain; charset=utf-8`. If the builder returns `undefined`, it calls `next()`.

## Relationships
- `src/app/routes.ts` mounts this router at `/`.
- `src/app/config.ts` supplies `securityTxtSettings()`, which feeds the security.txt builder.
- `src/app/security-txt.ts` supplies `buildSecurityTxt`, which produces the body or `undefined`.
- `src/infrastructure/http/response.ts` supplies `successResponse`, used only by the root ping.
- `src/infrastructure/runtime/readiness.ts` supplies `isServerReady()`, which decides the `/readyz` status code.
- `tests/contract/route-spec-parity.test.ts` is a related contract test. The file content does not show how it relates to these routes.

## Notes
- `/livez` and `/readyz` deliberately return empty bodies rather than the standard response envelope. Orchestrators read only the status code, and these endpoints are polled every few seconds.
- `/livez` never checks dependencies on purpose. A failed liveness check triggers a container restart, and a restart does not bring a downed database back.
- The security.txt route is an Express route, not a static file. `express.static` runs with `dotfiles: 'ignore'`, which would 404 any `.well-known` path.
- The security.txt route returns 404 until `NODE_SECURITY_CONTACT` and `NODE_SECURITY_EXPIRES` are set. It returns 404 again once the expiry date has passed, which is checked on each request.
- The 404 works by calling `next()`, which falls through to the ordinary 404 envelope mounted after this router.
- The file's comments point to `docs/operate/health-checks.md#liveness-and-readiness` for the probe semantics.
