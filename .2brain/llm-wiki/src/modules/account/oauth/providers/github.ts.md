---
source: src/modules/account/oauth/providers/github.ts
source_sha256: 1de2efbf880b13899b243b6637b34d2b6c766f86940e32374fc3ef287b2a35bb
context_sha256: 9b967bd831ac2501d79fc597026616b7b05528abbab054687bcbe7e1554150d7
generated_at: 2026-12-14T11:32:53.033285+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/oauth/providers/github.ts

## Purpose
Implements the GitHub provider behind the app's OAuth port. GitHub uses plain OAuth2 with no ID token. After the code exchange, the identity is assembled from two GitHub REST calls: `/user` for the profile, and `/user/emails` for the primary email, which `/user` omits when it is private.

## Key elements
- `githubOAuthProvider` (export, typed `OAuthProvider`): the provider object, with `name: 'github'`.
  - `authorizeUrl(state, redirectUri, codeChallenge)` builds the authorization URL with PKCE. It requests the scopes `read:user user:email`.
  - `exchangeCode(callbackUrl, expected)` redeems the code. It then calls `/user` and `/user/emails` in parallel and maps the results to an `OAuthIdentity`.
- `SERVER`: GitHub's authorize and token endpoints, hard-coded because GitHub publishes no discovery document. `issuer` is only a label the library requires.
- `githubUserSchema`: zod schema for `/user`. `id` and `login` are required. `name` and `avatar_url` are nullish.
- `githubEmailsSchema`: zod schema for the `/user/emails` array (`email`, `primary`, `verified`).
- `githubApiGet(path, accessToken)`: bearer-authenticated `fetch` to `https://api.github.com`.
  - Sends `Accept: application/vnd.github+json`.
  - Times out after `OAUTH_FETCH_TIMEOUT_MS`.
  - Uses `redirect: 'error'`.
  - Throws on a non-OK status.
  - Reads the body through `readCappedJson` with `DEFAULT_BODY_CAP_BYTES`.
- `identityOf(user, emails)`: picks the primary email and returns the identity.
  - `providerId` is `String(user.id)`.
  - `emailVerified` is the primary entry's `verified` flag.
  - `name` is `user.name ?? user.login`.
  - `imageUrl` is `user.avatar_url ?? undefined`.
  - Throws if no email is marked primary.

## Relationships
- `./port`: supplies the `OAuthProvider` and `OAuthIdentity` types this file implements and returns.
- `./client`: supplies `configurationFor`, `authorizationUrlFor` and `redeemCode`. These perform the library-level authorization URL and code exchange, so this file only handles the GitHub-specific parts.
- `../config`: supplies `OAUTH_FETCH_TIMEOUT_MS` for the API call timeout.
- `@infrastructure/http/read-capped-body`: supplies `readCappedJson` and `DEFAULT_BODY_CAP_BYTES`, which bound the size of API responses.
- `./index`: the providers registry, which presumably registers this provider under its `name` key.
- `src/modules/account/tests/unit/oauth-github.test.ts`: the unit test for this provider.

## Notes
- Responses are validated with zod rather than cast. This stops a malformed `/user` answer from producing the providerId `"undefined"` and merging unrelated accounts into one identity row.
- Only the primary email is used. A non-primary verified address is deliberately not treated as the same claim.
- The code exchange is done by the library, which also rejects GitHub's habit of answering a failed exchange with HTTP 200 and an `error` body.
- Redirects on API calls are errors, not followed.
- The file says GitHub has supported PKCE since July 2025.
