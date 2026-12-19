---
source: src/infrastructure/adapters/pinned-https.ts
source_sha256: 8693d413b749f27eea9bfd3f765e348436619641f6e96d48e37e9268a0ffaa66
<<<<<<< HEAD
context_sha256: 34ec44ad3eee0951c7ef9ee7e12540d74c95abf4c5970b34ed63ec40ce4db671
generated_at: 2026-12-14T10:51:23.786811+00:00
=======
context_sha256: c77daa0d8d5a861f2f46569eeca97d5968a478525718ad4602c843e8b9c15682
generated_at: 2026-12-19T06:12:22.027656+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/pinned-https.ts

## Purpose
<<<<<<< HEAD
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
=======
This file is the single outbound HTTPS path for URLs supplied by a user or a provider. Each request is SSRF-checked, DNS-pinned to the validated address, and never redirected. Webhook delivery and the avatar download both use it. It lives in its own file so that `remote-image.test.ts` can mock `ssrf-guard.ts` whole and the request code keeps that seam.

## Key elements
- **`PinnedHttpsRequestOptions`** is the options interface for one request:
  - `method`: the HTTP method.
  - `headers?`: optional request headers.
  - `body?`: an optional string body. It is written as given, and the caller sets `content-length`.
  - `signal`: the caller's `AbortSignal`. It covers DNS resolution, the connection and the response wait.
- **`pinnedHttpsRequest(rawUrl, options)`** returns a `Promise<IncomingMessage>` that resolves once the response headers arrive. It works in this order:
  1. It calls `resolveSafeOutboundTarget(rawUrl, signal)` from the guard, which resolves and validates the host.
  2. It builds an `https.request` using the original `target.hostname`, the URL's port (default 443), `pathname + search`, the method and the headers.
  3. It passes the guard's `target.lookup` as `lookup`, and the caller's `signal`.
  4. It calls `outgoing.end(body)`.

## Relationships
- **`ssrf-guard.ts`**: supplies `resolveSafeOutboundTarget`, which returns the `hostname` and pinned `lookup`. A guard refusal rejects the promise with `SsrfRefusedError`, and no request is made.
- **`remote-image.ts`** and **`webhook-delivery.ts`**: the two callers named in the module doc, for the avatar download and webhook delivery. This page's source does not show the call sites.
- **`provider-registry.ts`**: a graph neighbor. The file itself shows no interaction with it.
- **`pinned-https.test.ts`**: the unit tests for this module.

## Notes
- The guard runs before the socket is opened. The socket is then pinned to the validated address, so a second DNS answer can't reach a private range.
- `hostname` stays the original host rather than the IP. TLS SNI and certificate verification therefore check the real name, and only the socket address is pinned.
- Redirects are never followed. A 3xx comes back as a normal response, and the caller must refuse it.
- The response body is not read here. The caller must drain or cap it.
- Only `https:` URLs pass the guard.
- Aborting via `signal` destroys the request with an `AbortError`.
- Request errors reject the promise through `outgoing.on('error', reject)`.
>>>>>>> core
