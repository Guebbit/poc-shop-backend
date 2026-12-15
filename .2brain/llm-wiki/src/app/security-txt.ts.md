---
source: src/app/security-txt.ts
generated_at: 2026-12-14T10:43:46.248080+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/security-txt.ts

## Purpose
Builds the body of the security.txt file (RFC 9116), served at the `/.well-known/security.txt` URL path, as a pure function over already-parsed settings, so the route and the tests share one source. It is opt-in: a fork never publishes the boilerplate author's contact by accident, and the file is withheld again once its `Expires` date has passed.

## Key elements
- `SecurityTxtSettings` (interface): the parsed variables read: `NODE_SECURITY_CONTACT`, `NODE_SECURITY_EXPIRES` (ISO date), `NODE_SECURITY_POLICY_URL`, `NODE_URL`. All are optional.
- `parseExpires` (private): returns a `Date` for `NODE_SECURITY_EXPIRES`, or `undefined` if it is unset, blank, or not parseable.
- `buildSecurityTxt(environment, now = new Date())`: returns the file text, or `undefined` when there is no usable contact, no usable `Expires`, or `Expires` is not strictly in the future. Output lines, in order:
  - `Contact`
  - `Expires` (re-serialised with `toISOString()`)
  - `Policy` (only if set)
  - `Preferred-Languages: en` (always)
  - `Canonical` (only if `NODE_URL` is set)

  Lines are joined with `\n` and the text ends with a trailing newline.

## Relationships
- `src/app/config.ts`: the settings interface's doc comment points to `config.ts#securityTxtSettings` as the source of the parsed values.
- `src/app/system-routes.ts`: the route that serves the file. Per the doc comments, it answers 404 when `buildSecurityTxt` returns `undefined`.
- `tests/unit/app/security-txt.test.ts`: unit tests for this module. They pass a custom `now` so they don't have to wait for a date.

## Notes
- Eligibility is re-checked on every call, not at boot, because a server may run for months and `Expires` can pass in the meantime.
- Only `Contact` and `Expires` are required by RFC 9116, so the file is published only when both are usable.
- `Canonical` is built with `new URL()` against the URL path `/.well-known/security.txt`, so `NODE_URL` works with or without a trailing slash.
- A bare date in `NODE_SECURITY_EXPIRES` is accepted and normalised to a full ISO 8601 date-time.
- `Preferred-Languages` is hard-coded to `en`.
