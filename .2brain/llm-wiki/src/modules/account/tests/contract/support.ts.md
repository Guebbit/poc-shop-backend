---
source: src/modules/account/tests/contract/support.ts
source_sha256: 119c90a35bd528783deae250b52123a368bc5b87d87817630c1f9290b7d3848d
context_sha256: 4665ea8797dd317aa3060efb1b2dc84a19a7a4bc2e1d0a954bf960ac390163da
generated_at: 2026-12-14T11:45:50.233210+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/contract/support.ts

## Purpose
Shared setup helpers for the account contract test suites. They hide the differences between the `jwt` and `cookie` session modes, so the same test code works in both.

## Key elements
- **`loginWithCookie(overrides?)`**: creates a user with `createUser`, then POSTs `/account/login` using `PLAIN_PASSWORD`.
  - It throws if the status isn't 200 or no `__Host-session` cookie is set.
  - It returns `{ user, bearer, jwtCookie }`.
  - `bearer` is `Bearer <response.body.token>` in `jwt` mode. Otherwise it falls back to the cookie's value, which is the `ses_…` session id.
  - It keeps both the bearer and the session cookie. The cookie is what `current`, logout and refresh depend on, and `authenticateAs` deliberately drops it.
- **`bearerIn(response)`**: builds a `Bearer …` header from `body.token` or, failing that, `body.sessionToken` (or an empty string). It is meant for login, re-proof or password-change responses.
- **`claimedAmr(response, userId)`**: returns the `amr` claim for the session a response opened.
  - In `jwt` mode it decodes `body.token` with `decodeJwt`.
  - In `cookie` mode the credential is opaque. It reads the `amr` of the newest row from `sessionRowsOf(userId)` and returns `[]` if there is none.

## Relationships
- Reads `getSessionMode()` from `src/modules/account/session/config.ts` to choose between the JWT and database paths.
- Uses `sessionRowsOf` from `src/modules/account/tests/factories.ts`.
- Uses `createUser` and `PLAIN_PASSWORD` from `src/modules/users/tests/factories.ts`.
- Uses `api` from `@tests/http` (`tests/support/http.ts`) and `setCookie` and `cookieValue` from `@tests/cookies` (`tests/support/cookies.ts`). `tests/support/api.ts` is also a graph neighbor, but this file doesn't import it directly.
- The contract suites `api.contract.test.ts`, `oauth.contract.test.ts`, `reauth.contract.test.ts` and `shop.contract.test.ts` are the neighbors in the same directory. Their relationship to this file is graph adjacency only. This file does not import them, and its header says the suites share this setup.

## Notes
- The `cookie` mode bearer is the session id itself. `Authorization: Bearer ses_…` is accepted as well as the cookie.
- `claimedAmr` assumes the newest session row (`rows.at(-1)`) belongs to the response being checked.
