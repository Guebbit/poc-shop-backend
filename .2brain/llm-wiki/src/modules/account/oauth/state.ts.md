---
source: src/modules/account/oauth/state.ts
source_sha256: be40836236e377697e22bab9fc1075d56f2db52f0e809f8a4841278922db0fe2
context_sha256: c066ff15732aaed4baeb4e6cbe34b0db04ba15cf74d775a02d8c6449415aa2ef
generated_at: 2026-12-14T11:33:34.479434+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/oauth/state.ts

## Purpose
Owns the short-lived, per-attempt cookies an OAuth login needs before the browser leaves for the provider. It covers the CSRF `state` (a double-submit cookie, not a server-side session), the PKCE `verifier`, the saved `continue` path, the saved `locale`, and the account-link cookie. It also holds the validators that stop the two untrusted values (`continue`, `locale`) from being trusted blind. Neither `state` nor `verifier` needs a new server secret. Background is in `docs/understand/defences/authentication.md#federated-login`.

## Key elements
- **Cookie name constants**: `OAUTH_STATE_COOKIE`, `OAUTH_VERIFIER_COOKIE`, `OAUTH_CONTINUE_COOKIE`, `OAUTH_LOCALE_COOKIE` and `OAUTH_LINK_COOKIE`. All come from the generated `cookieData`.
- **`generateOAuthState()`**: 16 random bytes as hex (128 bits).
- **`generateCodeVerifier()`**: 32 random bytes as base64url, which gives 43 characters (RFC 7636 §4.1).
- **`codeChallengeOf(verifier)`**: the S256 transform, a SHA-256 hash as base64url (RFC 7636 §4.2).
- **`create*Cookie` / `destroy*Cookie`**: a set and a clear function for each of the state, verifier, link, continue and locale cookies. They take an Express `Response`.
- **`stateMatches(cookieValue, queryValue)`**: true only when both values are strings, the cookie value is non-empty, and the two are equal. It uses a plain comparison.
- **`isSameOriginPath(value)`**: type guard for a `continue` target. It must start with `/`. The value is resolved with WHATWG `URL` against a placeholder origin, and it passes only if the origin is unchanged and the resolved pathname equals the path as written. This rejects absolute URLs, `//host`, `/\host` and dot-segment tricks.
- **`isLocaleTag(value)`**: type guard that checks only that the value looks like a BCP 47 tag. It is deliberately looser than the set of locales actually served.

## Relationships
- Imports `hostCookieOptions` from `src/modules/account/session/cookies.ts` and spreads it into `oauthCookieOptions()`, adding the attempt's `maxAge`.
- Is used by the OAuth controllers `get-oauth-start.ts`, `get-oauth-callback.ts` and `post-oauth-link-start.ts`. The start controllers set the cookies, and the callback validates and clears them. The link start is the one that sets the link cookie.
- Is covered by `src/modules/account/tests/unit/oauth-state.test.ts` and `tests/unit/scenarios/oauth-providers.test.ts`.
- `scenarios/support/doubles/account/oauth-fake.ts` is a graph neighbor, presumably because the OAuth provider fake relies on these helpers.

## Notes
- All the cookies share one lifetime (minutes-scale). Every `destroy*` function is meant to be called at the same points as `destroyStateCookie`, on both callback success and failure.
- Cookies are set with `hostCookieOptions()`. The `__Host-` prefix stops a sibling subdomain from planting them, which keeps the double-submit check from being defeated by injecting both halves.
- `isSameOriginPath` and `isLocaleTag` are applied twice. They run once at the start controller on the query param, and again at the callback on the cookie, because cookies are client-writable. `create(Continue|Locale)Cookie` should only receive already-validated values.
- `stateMatches` defeats a forged callback, not a guessed one. Neither side is secret, so no constant-time comparison is used.
- `isSameOriginPath` is meant to follow the same rule as the frontend's own `isSameOriginPath`, not to be a second rule.
