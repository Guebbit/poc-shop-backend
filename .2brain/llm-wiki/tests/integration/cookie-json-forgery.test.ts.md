---
source: tests/integration/cookie-json-forgery.test.ts
source_sha256: e0d7d86dd330a2053ff05018e1a8b25b732aff2123b0e9f7db5574f20895b4b6
context_sha256: 427271a094bc6cbe435c518e1f856f7ca9b736610d9b73a6cc2984d2c198513d
generated_at: 2026-12-14T15:35:32.917716+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/cookie-json-forgery.test.ts

## Purpose
Integration test guarding against NoSQL-injection-style cookie forgery. `cookie-parser` turns a `j:`-prefixed cookie value into parsed JSON, so a cookie like `<session cookie>=j:{"$ne":null}` would reach a controller as an object. The test checks that the session-cookie reader returns a string or nothing, so that an object never reaches a Mongo filter or a string method and causes a 500.

## Key elements
- `app`: a bare Express app with `cookieParser()` mounted. It has one route, `GET /read`, that responds 200 with `{ session: readSessionCookie(request) ?? null }`.
- `describe('a j: cookie on a credential read')`: the test group, with two cases:
  - A forged `j:{"$ne":null}` cookie (URI-encoded) yields status 200 and `{ session: null }`.
  - An ordinary value `ses_abc` is still read as the string `'ses_abc'`.
- Requests are driven with `supertest`, setting the `Cookie` header from `SESSION_COOKIE`.

## Relationships
- Imports `readSessionCookie` and `SESSION_COOKIE` from `@kernel/cookies` (`src/kernel/cookies.ts`). `readSessionCookie` is the unit under test, and `SESSION_COOKIE` supplies the cookie name.
- It does not use any sign-in or auth module. Only the cookie reader is exercised.

## Notes
- `cookie-parser` is mounted on the test app to mirror the real app's setup. Without it, the `j:` parsing behavior being guarded against would not occur.
- The forged value is passed through `encodeURIComponent`, so the parser sees a URL-encoded cookie, as a real client would send it.
