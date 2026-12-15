---
source: src/app/security-txt.ts
generated_at: 2026-12-15T06:02:49.004736+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/security-txt.ts

## Purpose
Builds the body of a `security.txt` file (RFC 9116, served at the `/.well-known/security.txt` URL path) as a pure function over already-parsed settings. The route and the tests share this single source. Publishing is opt-in: a fork must never publish the boilerplate author's contact. It is also off once `Expires` has passed, because RFC 9116 §2.5.5 says an expired file should not be trusted.

## Key elements
- `SecurityTxtSettings` – interface for the inputs: optional `NODE_SECURITY_CONTACT`, `NODE_SECURITY_EXPIRES` (ISO date), `NODE_SECURITY_POLICY_URL`, and `NODE_URL` (the API's own origin, used for `Canonical`).
- `parseExpires` (module-private) – returns a `Date` for `NODE_SECURITY_EXPIRES`, or `undefined` if it is unset, blank, or unparseable.
- `buildSecurityTxt(environment, now = new Date())` – returns the file text, or `undefined` when it should not be published.
  - It returns `undefined` unless `Contact` is non-empty (after trimming) and `Expires` is a valid date strictly after `now`.
  - Output lines, in order: `Contact`, `Expires` (re-serialised with `toISOString()`, so a bare date is accepted), `Policy` (if set), `Preferred-Languages: en`, and `Canonical` (if `NODE_URL` is set).
  - Lines are joined with `\n` and the text ends with a trailing newline.

## Relationships
- `src/app/config.ts` – the settings are "already parsed" by `securityTxtSettings` in that file, which supplies the `SecurityTxtSettings` input.
- `src/app/system-routes.ts` – the route that serves the security.txt response. Per the module docs, it answers 404 when `buildSecurityTxt` returns `undefined`.
- `tests/unit/app/security-txt.test.ts` – tests the function, passing `now` explicitly so they need not wait for a date.

## Notes
- Expiry is checked on every call, not at boot, since a server can run for months.
- `Canonical` is built with `new URL('/.well-known/security.txt', NODE_URL)`, so `NODE_URL` works with or without a trailing slash.
- `NODE_URL` is not trimmed, unlike the contact and policy values.
- `Preferred-Languages` is hard-coded to `en`.
- Further docs are referenced at `docs/understand/security.md#reporting-a-vulnerability`.
