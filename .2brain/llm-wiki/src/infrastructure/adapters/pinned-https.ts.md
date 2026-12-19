---
source: src/infrastructure/adapters/pinned-https.ts
source_sha256: 8693d413b749f27eea9bfd3f765e348436619641f6e96d48e37e9268a0ffaa66
context_sha256: c77daa0d8d5a861f2f46569eeca97d5968a478525718ad4602c843e8b9c15682
generated_at: 2026-12-19T10:57:17.983516+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/pinned-https.ts

## Purpose
The single outbound HTTPS path for any URL supplied by a user or provider. Each request is SSRF-checked, DNS-pinned to the validated address, and never redirected. Webhook delivery and avatar download both use it. It lives in its own file so that `ssrf-guard.ts` can be mocked whole in `remote-image.test.ts` and the request still goes through that seam.

## Key elements
- `PinnedHttpsRequestOptions`: the options for one request.
  - `method`: HTTP method.
  - `headers?`: optional request headers.
  - `body?`: optional string body, written as given. The caller sets `content-length`.
  - `signal`: the caller's `AbortSignal`. It covers DNS resolution, the connection and the response wait.
- `pinnedHttpsRequest(rawUrl, options)`: returns `Promise<IncomingMessage>`, resolved once the response headers arrive.
  1. It calls `resolveSafeOutboundTarget(rawUrl, signal)` first.
  2. It then issues a `node:https` request using the target's `hostname` and `lookup`. The port is the URL's port, or 443 if none is given. The path is `pathname + search`.
  3. It ends the request with `body`.
  4. Request errors reject the promise.

## Relationships
- `ssrf-guard.ts`: provides `resolveSafeOutboundTarget`, which validates the URL and returns the `hostname` and pinned `lookup`. A refusal surfaces as an `SsrfRefusedError` rejection. Only `https:` URLs pass the guard.
- `remote-image.ts` and `webhook-delivery.ts`: the callers the module doc names (avatar download and webhook delivery). They own the response, so they drain or cap the body and refuse 3xx responses.
- `provider-registry.ts`: a graph neighbor. The file's content shows no direct interaction.
- `pinned-https.test.ts`: the unit tests for this module.

## Notes
- The guard resolves and validates the host before the socket is pinned to that address. A second DNS answer therefore can't reach a private range.
- `hostname` is the original host, not the pinned IP, so TLS SNI and certificate verification still check the name. Only the socket's address is pinned.
- Redirects are never followed. A 3xx comes back as an ordinary response.
- The response body is not read here.
- Aborting the signal destroys the request with an `AbortError`.
- Design notes are in `docs/understand/defences/ssrf.md#making-the-server-fetch`.
