---
source: src/modules/account/tests/unit/oauth-state.test.ts
source_sha256: 7a4be4a4211b04b2011588d0037b697ddc5bceafd79eecae43eb2a9563ae1ab3
context_sha256: 1ade783eda3380f5905fe638421ba9b14f15af91dcfbe01f9abc221497549d50
generated_at: 2026-12-14T11:59:46.080118+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/oauth-state.test.ts

## Purpose
Unit tests for the pure helper functions in `src/modules/account/oauth/state.ts`: the OAuth CSRF `state` token, the PKCE verifier/challenge pair, and the guards for the `continue` path and locale tag. Cookie handling is deliberately not covered here. Per the file's header, the integration/contract suites exercise that end to end.

## Key elements
- **`generateOAuthState`**: output must be 32 lowercase hex characters (128 bits), and two calls must differ.
- **`stateMatches`**: true only for an identical, non-empty pair. It returns false for a mismatch, a missing side, two empty strings, and an array value (Express returns a repeated query param as an array).
- **`generateCodeVerifier`**: output must be 43 base64url characters (256 bits), and two calls must differ.
- **`codeChallengeOf`**: deterministic, produces 43 base64url characters, and differs per verifier. It reproduces the RFC 7636 Appendix B worked example (`dBjftJeZ…` → `E9Melhoa…`).
- **`isSameOriginPath`**: open-redirect guard for the `continue` value.
  - Accepts a single leading slash, and keeps the query string and hash (including an apostrophe in the query).
  - Rejects `//host`, backslash or tab/newline tricks, absolute URLs, and paths with no leading slash.
  - Rejects paths that resolve elsewhere through dot segments, including the percent-encoded `%2e%2e` form (e.g. `/..//evil.example`, `/a/../b`).
  - Rejects non-strings, including arrays.
- **`isLocaleTag`**: accepts tags such as `it`, `en`, `pt-BR`, `zh-Hant-TW` and `fil`. Rejects empty or one-letter values, URLs, paths, markup, CRLF injection, underscore forms (`pt_BR`), too many subtags, arrays and `undefined`.

## Relationships
Imports all six functions from `src/modules/account/oauth/state.ts` (`../../oauth/state`) and tests them directly. It has no mocks and no other dependencies.

## Notes
- Many cases are security regressions: open redirect, header or markup injection through locale, and the array-from-repeated-query-param trap. The array trap is shared by `stateMatches` and `isSameOriginPath`.
- Two empty cookies must not count as a match.
- `isSameOriginPath` treats any path with `..` segments as invalid, even one that stays on-site (`/a/../b`), not only the ones that escape.
