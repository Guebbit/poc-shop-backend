---
source: src/app/security.ts
source_sha256: b0fca9257d160169ac4d5024677a09028072e547a48879513215fa16a8f44fb6
context_sha256: 68b89623c0537456b5228e7b56d09c705031f557367acffc9f15ddf3c501213d
generated_at: 2026-12-19T10:53:17.581047+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/security.ts

## Purpose
Groups the transport-level protections and body parsing for the Express app. Ordering matters here: `trust proxy` comes before the rate limiter, which keys buckets on `request.ip`. The rate limiter comes before the body parsers, so a throttled flood doesn't pay for parsing. The body parsers come before anything that reads `request.body`. The work is split into two installs so `src/app.ts` can serve static files between them. Infrastructure supplies the handlers. This file decides which ones the application installs and in what order.

## Key elements
- **`applyServerTimeouts(server)`** sets `headersTimeout`, `requestTimeout` and `keepAliveTimeout` on the Node `Server` from `appConfig()` (`NODE_HTTP_HEADERS_TIMEOUT_MS`, `NODE_HTTP_REQUEST_TIMEOUT_MS`, `NODE_HTTP_KEEP_ALIVE_TIMEOUT_MS`). The first two bound only how long a client takes to *send* a request (slowloris and slow-POST defence), never the handler. The keep-alive timeout must stay above the proxy's idle-to-app timeout, otherwise callers get 502s.
- **`installSecurity(app)`** installs, in order:
  - strong ETags (`app.set('etag', 'strong')`);
  - `dropUnownedValidators`;
  - `trust proxy`, set from `NODE_TRUST_PROXY_HOPS`. It is a hop count, never `true`, and `false` replaces `0` so express-rate-limit can detect a missing proxy;
  - `stampClientAddress`, which stamps the resolved client address on the span;
  - `helmet()`;
  - a middleware that adds `Vary: Origin` to every response;
  - strict `cors`;
  - `answerOptions(OPERATION_ROUTES, servedModuleNames, REQUEST_CONTENT_TYPES)` as the single `OPTIONS` responder.
- **`installRequestParsing(app)`** installs `rateLimiter`, then `requireDeclaredContentType(REQUEST_CONTENT_TYPES)`, followed by the JSON and body parsing steps. The file excerpt cuts off partway through this function. It imports `limitJsonDepth`, `JSON_BODY_TYPES`, `requireJsonObjectBody`, `cookieParser` and `express`, but the excerpt doesn't show how they are used.
- **`RAW_BODY_PATHS` and `isRawBodyPath(url)`** (module-private) are the paths whose bodies must survive parsing verbatim. `RAW_BODY_PATHS` is built once at import from each enabled module's `rawBodyPaths`, prefixed with the module's first mount `basePath` and lowercased. `isRawBodyPath` matches case-insensitively at a segment boundary (exact, `?`, or `/`), so `/inbound-test` doesn't match `/inbound`.

## Relationships
- **`src/app.ts`** calls the two installers and the timeouts function. It serves static files between `installSecurity` and `installRequestParsing`, so static assets don't spend the rate-limit budget.
- **`src/app/config.ts`** supplies `appConfig()` for the trust-proxy hop count and the three HTTP timeouts.
- **`src/modules.ts`** supplies `enabledModules` (for raw-body paths) and `servedModuleNames` (for `answerOptions`).
- **Middlewares under `src/infrastructure/http/middlewares/`** are `rate-limit` (`rateLimiter`), `content-type` (`requireDeclaredContentType`), `json-depth`, `json-object` and `method-not-allowed` (`answerOptions`).
- **`src/infrastructure/http/origins.ts`** provides `isAllowedOrigin`, used by the CORS origin callback.
- **`src/infrastructure/http/preconditions.ts`** provides `dropUnownedValidators`. It also defines the `If-Match` header that CORS allows.
- **`src/infrastructure/runtime/otel-sdk.ts`** provides `stampClientAddress`.
- **`@api/request-content-types` and `@api/operation-routes`** provide the contract data passed to the content-type check and `answerOptions`.
- **`package.json`** declares the `helmet`, `cors`, `cookie-parser` and `express` dependencies.
- **Tests:** `tests/cross-cutting/security-headers-conformance.test.ts` and `tests/integration/raw-body.test.ts` exercise this behaviour.
- **`docs/understand/extension-points.md`** is a neighbor in the graph.

## Notes
- **CORS refusal:** the CORS origin callback returns `callback(null, false)` for a refused origin, never an `Error`. An error would make valid requests answer 500. Requests with no `Origin` header (curl, healthchecks) are allowed.
- **`preflightContinue: true`:** every `OPTIONS` falls through to `answerOptions`, so the status and `Allow` header don't depend on the caller's Origin.
- **`Vary: Origin`:** it is set on every response so a shared cache can't serve a header-less variant to the real frontend (relevant to cacheable public reads like `GET /config`).
- **CORS header lists:** `allowedHeaders` and `exposedHeaders` are explicit. A header a browser client sends must appear in `allowedHeaders`, or the preflight fails. A header it needs to read, such as `ETag`, `Location`, `Content-Disposition`, `RateLimit` or `Idempotent-Replayed`, must appear in `exposedHeaders`.
- **Raw-body matching:** the paths are lowercased because Express routes case-insensitively.
