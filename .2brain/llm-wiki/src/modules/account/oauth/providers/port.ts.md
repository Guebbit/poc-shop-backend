---
source: src/modules/account/oauth/providers/port.ts
source_sha256: 0b039b71706668f0bd297046ca66edc9e5b63ab6b1a9c5b3a4d9ba55ebd9d5bb
context_sha256: add828f625a4fdb0ac06ce2a7c2dc4880547a9d1d7e1a3a7e06ac974f616592f
generated_at: 2026-12-14T11:33:18.299966+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/oauth/providers/port.ts

## Purpose
Defines the OAuth provider port: the interface a real identity provider (e.g. Google, GitHub) implements to plug into the account module. Unlike a module's single-provider port, several implementations can be enabled at once, so selection happens in the registry in `./index` instead of a single `NODE_*_PROVIDER` switch. The file contains types only.

## Key elements
- **`OAuthIdentity`**: the result of a successful token exchange.
  - `providerId` is the provider's stable `sub`. It is the identity key stored by `src/modules/account/services/oauth.ts`, not `email`.
  - `email` is the provider's claimed address.
  - `emailVerified` is the provider's own claim that the email is verified.
  - `name` and `imageUrl` are optional.
- **`OAuthExpectation`**: what a login attempt stored at the start, for the callback to be checked against.
  - `state` is the CSRF token.
  - `codeVerifier` is the PKCE secret.
- **`OAuthProvider`**: one provider.
  - `name` is persisted on `OAuthAccount.provider` and returned by `enabledProviders()`.
  - `authorizeUrl(state, redirectUri, codeChallenge)` builds the consent URL. It sends `code_challenge` with `code_challenge_method=S256` (RFC 7636).
  - `exchangeCode(callbackUrl, expected)` turns an authorization code into an `OAuthIdentity`.

## Relationships
- `src/modules/account/oauth/providers/github.ts` and `src/modules/account/oauth/providers/google.ts` are the concrete providers that implement `OAuthProvider`. `src/modules/account/oauth/providers/client.ts` sits alongside them in the same directory.
- `src/modules/account/oauth/providers/index.ts` holds the registry that selects among enabled providers, which is where `enabledProviders()` comes from.
- `src/modules/account/services/oauth.ts` consumes `OAuthIdentity`. It stores `providerId` as the identity key and refuses to link an unverified email to an existing password account.
- `scenarios/support/doubles/account/oauth-fake.ts` is a test double for the port. `src/modules/account/tests/integration/oauth-link.test.ts` is an integration test of the linking flow.

## Notes
- `redirectUri` is always server-derived and never taken from the request.
- The state is minted, and the PKCE challenge computed via `codeChallengeOf`, by a `state` module the doc comments reference.
- `exchangeCode` takes the full `callbackUrl` on the `NODE_URL` base. It carries the real query string the provider's redirect arrived with (`code`, `state`, and `iss` when sent) and must not be rebuilt. The underlying library validates the whole response, and the redirect URI is this URL without its query.
- `exchangeCode` throws on these failures:
  - a `state` mismatch;
  - a malformed response (a repeated or foreign parameter, or a foreign `iss`);
  - a failed exchange;
  - an unparseable provider answer.
