---
source: tests/support/cookies.ts
source_sha256: ec51512cab246be70205a8644bd24d721dcd0e01c7a50f71d11bc05f786d56b4
context_sha256: 91663ab97167d4abf7849f3a5082c113763e3b74177bed419ff2f35508a302cb
generated_at: 2026-12-14T15:59:35.233698+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/cookies.ts

## Purpose
Test helpers for reading `Set-Cookie` headers off supertest responses. Node returns `set-cookie` as an array, or as a bare string when only one cookie is set, while superagent types headers as a flat `Record<string, string>`. These helpers normalise both shapes so tests don't need casts.

## Key elements
- `setCookie(response, name)`: returns the full `Set-Cookie` directive string for the cookie named `name` (matched by `name=` prefix), or `undefined` if the response set none by that name.
- `cookieValue(cookie)`: returns the value between the first `=` and the first `;` of a `name=value` string or `Set-Cookie` line, passed through `decodeURIComponent`.
- `cookieHeader(response, ...names)`: builds a single `Cookie` request header (`a=1; b=2`) from the named cookies a response set, so a follow-up request can carry them. Each directive is cut at the first `;`, which drops the attributes (flags). It throws `Error('Response set no "<name>" cookie')` if any requested cookie is missing.

## Relationships
The listed neighbors are the account module's contract tests (`api`, `login-paths`, `oauth`, `session-view`) and its integration tests (`auth-races`, `cookie-hardening`, `delete-account`, `device-cookie-budget`, `idle-timeout`, `link-crash-window`, `login-restore`, `oauth-links`, `oauth-provider-route`, `revocation-causes`). They depend on this file to inspect the cookies that auth responses set and to replay session or device cookies on later requests. The file has no imports of its own.

## Notes
- `response` is typed structurally as `{ headers: Record<string, unknown> }`, so any supertest response works.
- `cookieHeader` fails loudly on a missing cookie. The doc comment calls this a caller bug.
- `cookieValue` URL-decodes its result. `cookieHeader` does not, and passes the raw encoded value through.
