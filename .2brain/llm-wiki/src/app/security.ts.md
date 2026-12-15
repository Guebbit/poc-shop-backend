---
source: src/app/security.ts
source_sha256: b0fca9257d160169ac4d5024677a09028072e547a48879513215fa16a8f44fb6
context_sha256: f0f7807a28b460b5ab77d3e15746462533ef4d3e1c1418212c605eafe57f41b3
generated_at: 2026-12-14T10:44:08.653161+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/security.ts

## Purpose
Groups the transport-level protections and body parsing for the Express app, because their order matters: `trust proxy` before the rate limiter (which keys on the resolved client IP), the rate limiter before body parsers (so throttled floods don't pay for parsing), and parsers before anything reading the request body. It exposes two install steps so `src/app.ts` can serve static files between them. Infrastructure supplies the handlers; this file decides which are installed and in what order.

## Key elements
- `applyServerTimeouts(server)`: sets `headersTimeout`, `requestTimeout` and `keepAliveTimeout` on the Node `Server` from `appConfig()` (`NODE_HTTP_HEADERS_TIMEOUT_MS`, `NODE_HTTP_REQUEST_TIMEOUT_MS`, `NODE_HTTP_KEEP_ALIVE_TIMEOUT_MS`). This bounds how long a client may take to *send* a request (slowloris and slow-POST), not how long handlers run.
- `installSecurity(app)`: installs, in order:
  - strong ETags (`etag` = `'strong'`)
  - `dropUnownedValidators`
  - `trust proxy`, set from `NODE_TRUST_PROXY_HOPS`
  - `stampClientAddress`
  - `helmet()`
  - a middleware that adds `Vary: Origin` to every response
  - strict `cors`
  - `answerOptions(OPERATION_ROUTES, servedModuleNames, REQUEST_CONTENT_TYPES)`, the single `OPTIONS` answer
- `installRequestParsing(app)`: installs `rateLimiter` first, then `requireDeclaredContentType(REQUEST_CONTENT_TYPES)`, then the JSON and body parsing steps. The visible part of the file ends partway through this function.
- `RAW_BODY_PATHS` / `isRawBodyPath(url)` (module-private): the list of paths whose body must survive parsing verbatim. It is built once at import from each enabled module's `rawBodyPaths`, prefixed with the module's first mount `basePath`, and lowercased. Matching is case-insensitive and happens at a segment boundary (exact, `?` or `/`), so `/inbound-test` does not match `/inbound`.

## Relationships
- `src/app.ts` calls `installSecurity` and `installRequestParsing`, with static files served in between, and applies `applyServerTimeouts` to the listening server.
- `src/app/config.ts`: `appConfig()` supplies the timeout values and `NODE_TRUST_PROXY_HOPS`.
- `src/modules.ts`: `enabledModules` supplies the raw-body paths and mounts; `servedModuleNames` is passed to `answerOptions`.
- `src/infrastructure/http/middlewares/`:
  - `rate-limit.ts`: `rateLimiter`
  - `content-type.ts`: `requireDeclaredContentType`
  - `json-depth.ts`: `limitJsonDepth` and `JSON_BODY_TYPES`
  - `json-object.ts`: `requireJsonObjectBody`
  - `method-not-allowed.ts`: `answerOptions`
- `src/infrastructure/http/origins.ts`: `isAllowedOrigin` decides which CORS origins are allowed.
- `src/infrastructure/http/preconditions.ts`: `dropUnownedValidators`; the CORS config also allows the `If-Match` header declared for it.
- `src/infrastructure/runtime/otel-sdk.ts`: `stampClientAddress` stamps the resolved client address onto the trace span.
- `package.json`: provides the `helmet`, `cors`, `cookie-parser` and `express` dependencies.
- `@api/request-content-types` and `@api/operation-routes` provide `REQUEST_CONTENT_TYPES` and `OPERATION_ROUTES`.
- Docs: `docs/understand/defences/denial-of-service.md`, `http-and-caches.md` and `infrastructure.md` describe these defences.

## Notes
- `trust proxy` is a hop **count**, never `true`, so Express counts back from the forgeable end of `X-Forwarded-For`. A count of `0` is set as `false`, not `0`. express-rate-limit tests `=== false` to warn about an `X-Forwarded-For` from an uncounted proxy.
- The CORS origin callback gets `false`, never an `Error`, for a refused origin. An error would make a valid call answer 500. Requests with no `Origin` are allowed.
- `preflightContinue: true` hands every `OPTIONS` to `answerOptions`, so the status and `Allow` don't depend on the Origin.
- `Vary: Origin` is set on every response so a shared cache can't serve a refused origin's header-less variant to the real frontend.
- The CORS `allowedHeaders` and `exposedHeaders` lists are explicit. A custom header the contract declares must be added to `allowedHeaders`, or browser preflights fail. A header a browser client needs to read must be added to `exposedHeaders`.
- `keepAliveTimeout` must stay above the reverse proxy's idle-to-app timeout. Otherwise the proxy can reuse a closed socket and return 502.
- `requestTimeout` is deliberately generous, because it also caps legitimate uploads (`NODE_MAX_UPLOAD_BYTES`).
- A write that declares no content type gets a 415 before any parser reads its body.
