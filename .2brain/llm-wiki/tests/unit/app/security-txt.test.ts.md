---
source: tests/unit/app/security-txt.test.ts
generated_at: 2026-12-14T16:09:31.695191+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/security-txt.test.ts

## Purpose
Unit tests for `buildSecurityTxt`, the pure function that renders the body of a `security.txt` file (the `/.well-known/security.txt` document defined by RFC 9116) from environment-style settings and a supplied clock. It pins the RFC 9116 rules: the file is only published when a contact and a usable, unexpired `Expires` are present.

## Key elements
- `NOW` — fixed `Date` (`2026-09-29T00:00:00Z`) passed to every call so expiry checks are deterministic.
- Test cases under `describe('buildSecurityTxt')`:
  - Returns `undefined` when `NODE_SECURITY_CONTACT` is missing.
  - Returns `undefined` when `NODE_SECURITY_EXPIRES` is missing or unparseable (e.g. `'soon'`).
  - With only the required settings, output is exactly `Contact: ...\nExpires: <ISO string>\nPreferred-Languages: en\n`. A date-only `2027-01-01` is normalized to `2027-01-01T00:00:00.000Z`, and unset optional fields are omitted.
  - Returns `undefined` once `Expires` has passed. Expiring at exactly `NOW` counts as expired.
  - Expiry is judged against the `Date` passed on each call (`2026-09-30T23:59:59Z` publishes, `2026-10-01T00:00:01Z` does not), so a running server stops publishing after expiry.
  - Sets `Policy:` from `NODE_SECURITY_POLICY_URL` and `Canonical:` from `NODE_URL`. A `NODE_URL` of `https://api.x.test/` yields `https://api.x.test/.well-known/security.txt`.

## Relationships
- Imports `buildSecurityTxt` from `@app/security-txt` (`src/app/security-txt.ts`), the only unit under test. The tests pass plain settings objects and a `Date`, so no server, environment, or mocking is involved.

## Notes
- The function signature used here is `buildSecurityTxt(settings, now)`. It returns a string, or `undefined` when the file should not be served.
- Tests use the global `describe`/`it`/`expect`, with no explicit imports for them.
