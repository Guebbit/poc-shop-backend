---
source: tests/unit/app/security-txt.test.ts
generated_at: 2026-12-19T12:42:17.906385+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/security-txt.test.ts

## Purpose
Unit tests for `buildSecurityTxt`, the pure function that builds the body of a `security.txt` file (RFC 9116) from environment-style settings and a supplied current time. The tests pin down when the file is published, which fields it contains, and how expiry is handled.

## Key elements
- `NOW`: fixed `Date` (`2026-09-29T00:00:00Z`) passed to every call, so expiry checks are deterministic.
- `describe('buildSecurityTxt')` cases:
  - Returns `undefined` when `NODE_SECURITY_CONTACT` is not set.
  - Returns `undefined` when `NODE_SECURITY_EXPIRES` is missing or unparseable (e.g. `'soon'`), because RFC 9116 requires `Expires`.
  - With only contact and expires, emits exactly `Contact`, `Expires` (normalized to ISO, e.g. `2027-01-01` becomes `2027-01-01T00:00:00.000Z`) and `Preferred-Languages: en`, each line ending in `\n`. Unset optional fields are omitted.
  - Returns `undefined` once `Expires` has passed. Expiring at exactly `NOW` also counts as expired.
  - Expiry is judged against the date passed as the second argument on each call. With `Expires` of `2026-10-01T00:00:00Z`, a call at `2026-09-30T23:59:59Z` returns a body and one at `2026-10-01T00:00:01Z` returns `undefined`.
  - Adds `Policy:` from `NODE_SECURITY_POLICY_URL`. Adds `Canonical:` from `NODE_URL`, as `<NODE_URL>/.well-known/security.txt`, with no doubled slash when `NODE_URL` ends in `/`.

## Relationships
- Imports `buildSecurityTxt` from `@app/security-txt` (`src/app/security-txt.ts`), the only module under test. The tests call it with plain settings objects and a `Date`, with no I/O or mocking.

## Notes
- The function takes the clock as an argument, so a long-running server stops publishing the file once `Expires` passes without a restart.
- Input keys are `NODE_SECURITY_CONTACT`, `NODE_SECURITY_EXPIRES`, `NODE_SECURITY_POLICY_URL` and `NODE_URL`.
