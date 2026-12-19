---
source: src/app/security-txt.ts
generated_at: 2026-12-19T10:53:05.415250+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/security-txt.ts

## Purpose
Builds the body of the served security.txt document (RFC 9116, exposed at the `/.well-known/security.txt` URL path) as a pure function over already-parsed settings. The route and the tests share this one source. Publishing is opt-in, so a fork never exposes the boilerplate author's contact. It also turns itself off once `Expires` has passed.

## Key elements
- `SecurityTxtSettings` – interface for the inputs: optional `NODE_SECURITY_CONTACT`, `NODE_SECURITY_EXPIRES` (ISO date), `NODE_SECURITY_POLICY_URL`, and `NODE_URL` (the API's own origin, used for `Canonical`).
- `parseExpires` (private) – returns a `Date` for the raw string, or `undefined` if it is blank, unset or unparseable.
- `buildSecurityTxt(environment, now = new Date())` – returns the file text, or `undefined` when nothing should be published.
  - It returns `undefined` if the contact is missing or blank, `Expires` is missing or invalid, or `Expires` is not strictly after `now`.
  - Otherwise it emits these lines, joined with `\n` and ending with a trailing newline: `Contact`, `Expires` (re-serialised with `toISOString()`), `Policy` (only if set), `Preferred-Languages: en`, and `Canonical` (only if `NODE_URL` is set).
  - `Canonical` is built with `new URL()` against the `/.well-known/security.txt` path and `NODE_URL`, so a trailing slash on `NODE_URL` doesn't matter.

## Relationships
- `src/app/config.ts` – supplies the parsed settings (`securityTxtSettings`) that match `SecurityTxtSettings`.
- `src/app/system-routes.ts` – the route that serves the file. An `undefined` result becomes a 404.
- `tests/unit/app/security-txt.test.ts` – exercises `buildSecurityTxt`, using the injectable `now` to avoid depending on real dates.

## Notes
- Expiry is checked on every call, not at boot, because the server may run for months.
- `Contact` and `Expires` are the only fields RFC 9116 requires. The file is published only when both are usable.
- `Contact`, `Policy` and `NODE_URL` are not validated or reformatted. Only `Contact` and `Policy` are trimmed.
- `Preferred-Languages` is hard-coded to `en`.
- Further documentation: `docs/understand/security.md#reporting-a-vulnerability`.
