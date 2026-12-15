---
source: src/modules/account/tests/integration/probes.test.ts
source_sha256: 4225016a39ee9ebb2cebaf007b06442e251b861af8bc038443676865c350d9a4
context_sha256: 2d92a44803053ae2ef64e2cee13d9093e2f633d607617e590a5e00d7e3fe2741
generated_at: 2026-12-14T11:51:37.994730+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/probes.test.ts

## Purpose
Integration test that checks each registered account probe from `probes.ts` returns the HTTP status its own `name` claims (for example, `'Probe: 409 on a signup that already exists'` should return 409). The probes are requests shipped in the generated API client collections because the contract can't describe them. This test runs them against the real app, so their descriptions are verified instead of trusted.

## Key elements
- `claimedStatus(name)`: pulls the first standalone three-digit number out of a probe name and returns it as the expected status. It throws if the name has no status.
- `probeByName(name)`: looks up a probe in the `probes` array by exact name. It throws if none matches, so a rename fails loudly.
- `setupTestDb()`: called at module level to set up the test database.
- Test `401 with a bogus token`: sends a GET to `probe.path` with `Authorization: Bearer not.a.real.token`.
- Test `409 on a signup that already exists`: creates a user with email `admin@example.com`. It then POSTs to `probe.path` with the probe's own `body`, overriding `email`, `password` and `passwordConfirm` with the seeded user's email and `PLAIN_PASSWORD`.
- Both tests assert `response.status` equals `claimedStatus(probe.name)`.

## Relationships
- `src/modules/account/probes.ts`: supplies the `probes` array under test, including each probe's `name`, `path` and `body`.
- `src/modules/users/tests/factories.ts`: supplies `createUser` and `PLAIN_PASSWORD`, used to seed the existing account for the 409 case.
- `tests/support/http.ts`: supplies `api()`, the request helper imported as `@tests/http`.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`, imported as `@tests/setup-test-db`.
- `tests/support/api.ts`: not imported directly by this file.

## Notes
- `{{seedToken}}` placeholders in probes that resolve against the full demo dataset (`scenarios/subjects.ts`) are not exercised here. Only probes that local fixtures can reproduce are covered, and a seeded row stands in by hand where needed.
- The expected status comes from the probe name, not a hardcoded number. Renaming a probe changes what is asserted, and a name with no status makes the test throw.
- The 401 probe's `Authorization` header is hardcoded in the test, not taken from the probe definition.
