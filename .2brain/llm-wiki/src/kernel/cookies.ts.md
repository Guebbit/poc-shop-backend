---
source: src/kernel/cookies.ts
source_sha256: 8332519f523d35f920fe8827cf90c84c7ce3172feeeccab7c1401ef194c9cec8
context_sha256: f96ef10dc2727162d37983816f321502c0ed228acfe68adc997d1bada9505c95
generated_at: 2026-12-14T11:19:54.491562+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/cookies.ts

## Purpose
Defines the session cookie's name and the helpers for reading it, plus the `Authorization: Bearer` parser. The session cookie is a sign-in module's own credential. It is also the SSE-only auth path in `src/kernel/middlewares/authorizations.ts`. Reading an arbitrary cookie is left to `src/infrastructure/http/cookies.ts`.

## Key elements
- **`SESSION_COOKIE`**: the cookie name, taken from `cookieData.session.name` (a generated cookie-data import). One neutral name serves both session modes. In `jwt` mode the cookie carries the refresh token, and in `cookie` mode it carries the session id. The `__Host-` prefix makes browsers refuse the cookie unless it is `Secure`, has `Path=/` and has no `Domain`. A sibling subdomain therefore can't set or overwrite it.
- **`bearerOf(authorization)`**: returns the token from an `Authorization` header that uses the `Bearer` scheme. It returns `undefined` if the header is absent or uses another scheme. The scheme word is matched case-insensitively (RFC 9110 §11.1, RFC 6750 §2.1) by the regex `/^bearer +(\S+)$/i`.
- **`readSessionCookie(request)`**: reads `SESSION_COOKIE` from a request's `cookies` via `cookieOf`.

## Relationships
- Depends on `src/infrastructure/http/cookies.ts` for the generic `cookieOf` reader.
- `src/kernel/middlewares/authorizations.ts` is described as using the session cookie for SSE-only auth. It is also the guard that authenticates requests, so it is the intended consumer of the Bearer parser.
- The account module's session code (`src/modules/account/session/cookie-strategy.ts`, `jwt-strategy.ts`, `cookies.ts`) and the controllers `get-oauth-callback.ts` and `get-refresh-token.ts` sit alongside this file in the graph. They are the session-cookie read sites that the `SESSION_COOKIE` doc comment refers to.
- Tests: `tests/unit/kernel/bearer.test.ts` and the integration tests `cookie-json-forgery.test.ts` and `cookie-json-forgery-logout.test.ts`. `src/modules/account/tests/factories.ts` is also a neighbor.

## Notes
- `bearerOf` is meant to be the only Bearer parser. The comment says the request guard and the logout that retires a credential must read the same one, so they cannot disagree about which token a request carries.
- `readSessionCookie` accepts `Pick<Request, 'cookies'>`, so it works with any object that has a `cookies` property, not only a full Express request.
