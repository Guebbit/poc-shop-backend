---
source: tests/unit/app/security-txt.test.ts
generated_at: 2026-12-15T06:42:30.323199+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/security-txt.test.ts

## Purpose
Unit tests for `buildSecurityTxt`, the pure function that renders the body of a `security.txt` file from settings and a supplied clock. The tests pin down when the file is published (RFC 9116 requires `Contact` and `Expires`) and what it contains.

## Key elements
- `NOW` — fixed `Date` (`2026-09-29T00:00:00Z`) passed as the second argument, so expiry checks are deterministic.
- Test cases in `describe('buildSecurityTxt')`:
  - Returns `undefined` when `NODE_SECURITY_CONTACT` is not set.
  - Returns `undefined` when `NODE_SECURITY_EXPIRES` is missing or unparseable (e.g. `'soon'`).
  - With only the two required settings, the output is exactly `Contact: ...\nExpires: <ISO>\nPreferred-Languages: en\n`. A date-only `2027-01-01` is normalized to `2027-01-01T00:00:00.000Z`. Unset optional fields are omitted.
  - Returns `undefined` when `Expires` is in the past or equal to the supplied date.
  - Expiry is judged against the date passed on each call: one second before `Expires` gives a body, and one second after gives `undefined`.
  - `Policy:` is added when `NODE_SECURITY_POLICY_URL` is set. `Canonical:` is added, built from `NODE_URL` as `https://api.x.test/.well-known/security.txt`.

## Relationships
- Imports `buildSecurityTxt` from `@app/security-txt` (`src/app/security-txt.ts`), the only unit under test. It is called directly with a plain settings object and a `Date`, with no server or HTTP layer involved.

## Notes
- The tests pass the date as an argument, and one test is titled "is judged against the clock at each call, so a running server stops publishing". The function therefore evaluates expiry at call time rather than once at startup.
- Settings are passed as plain objects with `NODE_SECURITY_*` and `NODE_URL` keys.
