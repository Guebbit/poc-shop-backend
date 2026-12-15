---
source: src/modules/account/tests/unit/oauth-github.test.ts
source_sha256: 4376a5f8e4e92e2880fe13df9b96f7d591fd941627e1bd3ab013af0657c19860
context_sha256: 778655303025412f374282ee03a8937b5c0d0b853922951e81ead0615779b979
generated_at: 2026-12-14T11:59:34.252977+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/oauth-github.test.ts

## Purpose
Jest unit tests for the GitHub OAuth provider (`src/modules/account/oauth/providers/github.ts`). They cover the authorize URL and the three-call code exchange (token, user profile, emails). Global `fetch` is mocked once per call, in the order the provider makes the calls.

## Key elements
- **Test constants and helpers**
  - `CLIENT_ID` and `REDIRECT_URI` are the values the tests expect to reach GitHub.
  - `CALLBACK` is a callback URL with `code=a-code&state=the-state`.
  - `EXPECTED` is `{ state: 'the-state', codeVerifier: 'the-verifier' }`.
  - `TOKEN` is a successful token response.
  - `jsonResponse(body, ok)` builds a real `Response` (status 200, or 400 when `ok` is false). A real `Response` is used because the provider reads the body through a stream with a byte cap.
  - `exchange()` calls `githubOAuthProvider.exchangeCode(CALLBACK, EXPECTED)`.
- **`beforeEach` / `afterEach`**
  - `beforeEach` sets the `NODE_OAUTH_GITHUB_CLIENT_ID` and `NODE_OAUTH_GITHUB_CLIENT_SECRET` env vars via `setEnvironment`.
  - `afterEach` calls `jest.restoreAllMocks()`.
- **`github provider configuration`**
  - `isOAuthProviderConfigured('github')` is true with both env vars set.
  - It is false when the client id is missing.
- **`githubOAuthProvider.authorizeUrl`**
  - The URL targets `https://github.com/login/oauth/authorize`.
  - It carries `client_id`, `redirect_uri`, `state`, a scope containing `user:email`, `code_challenge`, and `code_challenge_method=S256`.
- **`githubOAuthProvider.exchangeCode`**
  - Success: the identity is `{ providerId: '42', email, emailVerified, name, imageUrl }`, using the **primary** email.
  - Token request: it goes to `https://github.com/login/oauth/access_token` with an `accept: application/json` header. The form body carries the code, `code_verifier`, redirect URI, client id and client secret.
  - A forged `state` is rejected before any `fetch` call.
  - `name` falls back to `login` when the profile has no display name.
  - An unverified primary email is returned with `emailVerified: false`.
  - It rejects when no email is primary.
  - All three calls pass `redirect: 'error'`.
  - A response over the byte cap (1,048,577 bytes) is rejected. The cap's message appears in the error's `cause`.
  - It rejects on a token `error` payload.
  - It rejects on a non-2xx profile response.
  - It rejects a profile with no `id`, so `providerId` is never `"undefined"`. The error must name the `id` path.
  - It rejects an emails entry whose `primary` is not a boolean.
  - Timeout: with fake timers and a `fetch` that settles only when the request's `AbortSignal` fires, `exchange()` must reject. This shows the signal reaches the request.

## Relationships
- `src/modules/account/oauth/config.ts`: `isOAuthProviderConfigured` is tested directly.
- `src/modules/account/oauth/providers/github.ts`: the provider under test; its `githubOAuthProvider` export supplies `authorizeUrl` and `exchangeCode`.
- `tests/support/environment.ts`: imported as `@tests/environment`. `setEnvironment` sets and unsets the OAuth env vars per test.

## Notes
- `/user` and `/user/emails` are fetched concurrently (`Promise.all`). Even a test about a profile failure must queue a third mocked response.
- The id test matches the JSON path pattern `"path": ["id"]` rather than a bare `/id/`, because "Invalid input" also contains those letters.
- The timeout test calls `jest.useRealTimers()` only at the end of the test body. If an assertion fails first, fake timers stay on for later tests.
