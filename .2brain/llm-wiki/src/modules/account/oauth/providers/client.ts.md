---
source: src/modules/account/oauth/providers/client.ts
source_sha256: f80f60b9c803b20b020e43047a86397bb4368f79d18e8bedf49d7361b521d2b3
context_sha256: 5dd5d36effb0abd8121f10bd121482ecb391b8e8970863bb506606991fc984d5
generated_at: 2026-12-14T11:32:38.562144+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/oauth/providers/client.ts

## Purpose
Shared helper layer on top of `openid-client` for the OAuth provider adapters. It supplies the single hardened `fetch` that every provider call goes through (deadline, body cap, no redirects) and turns a provider's statically written-down server description into a client configuration. Endpoints are never discovered over the network, so a login has no extra request that could fail or be spoofed.

## Key elements
- `providerFetch` (module-private) – a `client.CustomFetch` used for all library calls (token exchange, key-set download). It:
  - combines the library's own abort signal (if any) with `AbortSignal.timeout(OAUTH_FETCH_TIMEOUT_MS)` via `AbortSignal.any`;
  - sets `redirect: 'error'`, so redirects are never followed;
  - reads the body through `readCappedText(response, DEFAULT_BODY_CAP_BYTES)` and returns a fresh `Response` with the original status, statusText and headers.
- `configurationFor(name, server)` – looks up credentials with `getOAuthCredentials(name)`, builds a `client.Configuration` (the client ID falls back to `''`; the secret is passed as a string, so it is sent as a `client_secret_post` body field), and installs `providerFetch` through `client.customFetch`. It is not memoised, so a provider becomes configured as soon as its variables are set.
- `authorizationUrlFor(configuration, { redirectUri, scope, state, codeChallenge })` – returns the consent-screen URL as a string, using `buildAuthorizationUrl`. PKCE is always `S256`.
- `redeemCode(configuration, callbackUrl, expected)` – wraps `authorizationCodeGrant`. The library checks the whole authorization response: a single `code`, `state` against `expected.state`, `error=` refused, and `iss` (RFC 9207, when the server metadata requires it). It sends `expected.codeVerifier`. For OpenID providers it also verifies the ID token (issuer, audience, expiry). It throws on a malformed response, state mismatch, provider refusal or ID token failure.

## Relationships
- `../config` (`src/modules/account/oauth/config.ts`) – provides `getOAuthCredentials` and `OAUTH_FETCH_TIMEOUT_MS`.
- `@infrastructure/http/read-capped-body` – provides `readCappedText` and `DEFAULT_BODY_CAP_BYTES`, used to cap provider response bodies.
- `./port` – provides the `OAuthExpectation` type (`state`, `codeVerifier`) taken by `redeemCode`.
- `./github` and `./google` – the two adapters that share these helpers. Each supplies its own static `server` metadata and calls the functions above.

## Notes
- The return type of `redeemCode` is spelled out as `client.TokenEndpointResponse & client.TokenEndpointResponseHelpers` on purpose. The library's inferred type carries an unexported brand symbol that declaration emit cannot name (TS4023). The brand only matters for `getDecryptedResponses`, which is unused here.
- `redirect: 'error'` means any provider redirect on these calls fails instead of being followed.
- Because the body is read as text and rebuilt into a new `Response`, only text bodies are supported, and they are limited by the byte cap.
