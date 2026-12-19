---
source: src/app/system-routes.ts
generated_at: 2026-12-19T10:53:34.371955+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/system-routes.ts

## Purpose
Defines the system-level Express routes that serve the process itself rather than a business domain: the root ping, the liveness and readiness probes, and the `/.well-known/security.txt` endpoint. It lives outside `src/modules` because these routes belong to no domain's business logic. `src/app/routes.ts` mounts its router at `/`.

## Key elements
- **`router`**: the exported Express `Router` holding all the routes below.
- **`GET /`**: the public ping. It returns `{ status: 'ok' }` with a 200 through `successResponse`. The client-facing frontend calls it for its API-down banner. It is not an orchestrator probe.
- **`GET /livez`**: liveness probe. It returns 200 with an empty body. It does no I/O and never checks a dependency, because a restart would not bring a downed database back.
- **`GET /readyz`**: readiness probe. It returns 200 if `isServerReady()` is true and 503 otherwise, with an empty body. Probes read the status code, so no JSON envelope is used.
- **`GET /.well-known/security.txt`**: the RFC 9116 disclosure contact. It builds the body with `buildSecurityTxt(securityTxtSettings())` and sends it as `text/plain; charset=utf-8`. If `buildSecurityTxt` returns `undefined`, it calls `next()`.

## Relationships
- **`src/app/routes.ts`**: mounts this router at `/`.
- **`src/app/security-txt.ts`**: provides `buildSecurityTxt`, which produces the body, or `undefined` when none should be served.
- **`src/app/config.ts`**: provides `securityTxtSettings()`, which is read on every request.
- **`src/infrastructure/http/response.ts`**: provides `successResponse`, used only by `GET /`.
- **`src/infrastructure/runtime/readiness.ts`**: provides `isServerReady()`, which `/readyz` uses.
- **`tests/contract/route-spec-parity.test.ts`**: a contract test related to these routes through the dependency graph. The file itself doesn't show what it checks.

## Notes
- The `security.txt` endpoint is deliberately an Express route and not a static file. `express.static` runs with `dotfiles: 'ignore'`, which would 404 any `.well-known` path.
- The `security.txt` endpoint returns 404 until the deployment sets `NODE_SECURITY_CONTACT` and `NODE_SECURITY_EXPIRES`. It returns 404 again once the expiry date has passed, which is checked per request. The 404 comes from calling `next()`, which falls through to the ordinary 404 envelope mounted after this router.
- `/livez` and `/readyz` deliberately return empty bodies. The comments call the readiness body "the contract". `/livez` links to `docs/operate/health-checks.md#liveness-and-readiness`.
