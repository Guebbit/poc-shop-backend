---
source: src/infrastructure/adapters/pinned-https.ts
source_sha256: 8693d413b749f27eea9bfd3f765e348436619641f6e96d48e37e9268a0ffaa66
context_sha256: 34ec44ad3eee0951c7ef9ee7e12540d74c95abf4c5970b34ed63ec40ce4db671
generated_at: 2026-12-14T10:51:23.786811+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/pinned-https.ts

## Purpose
Provides the single outbound HTTPS path for URLs supplied by users or providers. Each request is SSRF-checked, DNS-pinned to the validated address, and never redirected. Webhook delivery and avatar download both use it. It lives in its own file so that `ssrf-guard.ts` can be mocked whole in `remote-image.test.ts` while the request logic stays behind that seam.

## Key elements
- `PinnedHttpsRequestOptions`: the options for one request.
  - `method`: HTTP method.
  - `headers?`: optional request headers.
  - `body?`: optional string body, written as given. The caller sets `content-length`.
  - `signal`: the caller's `AbortSignal`. It covers DNS resolution, the connection and the wait for the response.
- `pinnedHttpsRequest(rawUrl, options)`: returns a `Promise<IncomingMessage>`.
  - It first calls `resolveSafeOutboundTarget(rawUrl, signal)`, which resolves and validates the host.
  - It then issues a `node:https` request using the guard's `hostname` and `lookup`. The port is the URL's port, or 443 if none is given. The path is `pathname + search`.
  - It resolves once the response headers arrive.
  - Request errors reject the promise.
  - A guard refusal rejects with `SsrfRefusedError`.

## Relationships
- `ssrf-guard.ts`: supplies `resolveSafeOutboundTarget`. That function returns the `hostname` and the pinned `lookup` used for the socket.
- `remote-image.ts` and `webhook-delivery.ts`: callers that make their outbound requests through `pinnedHttpsRequest`.
- `provider-registry.ts`: listed as a graph neighbor. This page's file content shows no direct interaction with it.
- `docs/understand/defences/ssrf.md`: the design rationale, referenced in the module doc (`#making-the-server-fetch`).
- `tests/unit/infrastructure/adapters/pinned-https.test.ts`: the unit tests for this module.

## Notes
- The `hostname` passed to `httpsRequest` is the original host, not the IP. TLS SNI and certificate verification therefore check the real name, and only the socket address is pinned.
- Redirects are never followed. A 3xx comes back as an ordinary response, and the caller must refuse it.
- The response body is not read here. The caller must drain or cap it.
- Only `https:` URLs pass the guard.
- Aborting the signal destroys the request with an `AbortError`.
