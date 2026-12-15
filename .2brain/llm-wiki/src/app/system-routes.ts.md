---
source: src/app/system-routes.ts
generated_at: 2026-12-15T06:03:00.337420+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/system-routes.ts

## Purpose
Defines the system-level Express routes that serve the process itself rather than a business domain. These are the root ping, the liveness and readiness probes, and the `/.well-known/security.txt` endpoint. They are kept out of `src/modules` because they don't belong to any domain's logic. `src/app/routes.ts` mounts the router at `/`.

## Key elements
- **`router`** is the exported Express `Router` holding all four routes.
- **`GET /`** is the public, client-facing ping. It returns `{ status: 'ok' }` with status 200 through `successResponse`. The frontend's API-down banner calls it. It is not an orchestrator probe.
- **`GET /livez`** is the liveness probe. It returns 200 with an empty body and does no I/O. It deliberately checks no dependencies, because restarting the container wouldn't fix a downed database.
- **`GET /readyz`** is the readiness probe. It returns 200 if `isServerReady()` is true and 503 otherwise, always with an empty body. The body is empty because orchestrators read only the status code, and the standard response envelope would add cost to a frequently polled endpoint.
- **`GET /.well-known/security.txt`** is the RFC 9116 disclosure contact. It calls `buildSecurityTxt(securityTxtSettings())` and sends the result as `text/plain; charset=utf-8`. If the builder returns `undefined`, it calls `next()` so the request falls through to the normal 404 handling.

## Relationships
- `src/app/routes.ts` mounts this router at `/`.
- `src/infrastructure/http/response.ts` supplies `successResponse`, which wraps the root ping response.
- `src/infrastructure/runtime/readiness.ts` supplies `isServerReady`, which `/readyz` uses.
- `src/app/security-txt.ts` supplies `buildSecurityTxt`, which renders the security.txt body.
- `src/app/config.ts` supplies `securityTxtSettings`, which is read on each security.txt request.
- `tests/contract/route-spec-parity.test.ts` is a neighbor in the dependency graph. The file itself doesn't show how the test uses these routes.

## Notes
- The security.txt endpoint is an Express route and not a static file, because `express.static` runs with `dotfiles: 'ignore'` and would 404 any `.well-known` path.
- The security.txt endpoint returns 404 until the deployment sets `NODE_SECURITY_CONTACT` and `NODE_SECURITY_EXPIRES`. It returns 404 again after that expiry date passes, which is checked on every request.
- `/livez` and `/readyz` intentionally bypass the JSON response envelope.
- The file's comments link to `docs/operate/health-checks.md#liveness-and-readiness` for the probe design.
